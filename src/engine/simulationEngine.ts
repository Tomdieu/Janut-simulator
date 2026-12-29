/**
 * Discrete-Event Simulation Engine
 * Executes flowcharts with support for:
 * 1. Sequential execution
 * 2. Conditional branching (Binary, Multi-way, Percentage split)
 * 3. Looping & iteration with backward feedback and iteration counters
 * 4. Parallel concurrency (Fork & Join)
 * 5. Data persistence (Database write/read) & I/O
 * 6. State boundaries (Start Pre-conditions & End Post-conditions)
 * 7. Swimlane responsibility assignment
 */

import {
  Scene,
  FlowNode,
  FlowEdge,
  SimulationStepRecord,
  ParallelVisit,
  StateMutation,
  TokenPacketData,
  ValidationIssue,
  VariableDeclaration,
  VariableValue,
  ExecutionIssue,
  ExecutionIssueCategory,
  NodeExecutionStatus,
  ConditionEvaluation,
  HttpRequestConfig,
  HttpRequestNode,
} from '../types/flow';
import {
  HttpExecutionResult,
  HttpRuntimeOptions,
  PreparedHttpRequest,
  buildHttpRequest,
  checkUrlSafety,
  executeHttpRequest,
  isSensitiveHeaderName,
  nodeToConfig,
} from './httpRequest.js';
import {
  buildDecisionExpression,
  coerceVariableValue,
  evaluateExpression,
  interpolateTemplate,
  isValidVariableName,
  truthy,
  valueToText,
} from './expression.js';

const round2 = (n: number) => Math.round(n * 100) / 100;
const formatAmount = (n: number) => valueToText(round2(n));
const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export const issueSeverity = (category: ExecutionIssueCategory): 'error' | 'warning' =>
  category === 'invalid_configuration' ? 'warning' : 'error';

export const makeExecutionIssue = (
  category: ExecutionIssueCategory,
  message: string
): ExecutionIssue => ({
  severity: issueSeverity(category),
  category,
  message,
});

export const deriveExecutionStatus = (issues: ExecutionIssue[]): NodeExecutionStatus =>
  issues.some((issue) => issue.severity === 'error')
    ? 'failed'
    : issues.length > 0
    ? 'warning'
    : 'success';

function buildInitialVars(scene: Scene): Record<string, VariableValue> {
  const vars: Record<string, VariableValue> = {};
  (scene.variables || []).forEach((decl) => {
    const name = (decl.name || '').trim();
    if (!name || !isValidVariableName(name)) return;
    vars[name] = coerceVariableValue(decl.type, decl.initialValue);
  });
  return vars;
}

interface PendingToken {
  nodeId: string;
  incomingEdgeId?: string;
  fromNodeId?: string;
  amount?: number;
  label?: string;
  branch?: SimulationStepRecord['branchTaken'];
  iteration?: number;
  vars?: Record<string, VariableValue>;
  arrivalTokens?: TokenPacketData[];
}

/** One HTTP call the engine wants the caller to perform. */
export interface PendingHttpTask {
  kind: 'http-task';
  nodeId: string;
  config: HttpRequestConfig;
  request: PreparedHttpRequest;
}

type FlowYield = SimulationStepRecord | PendingHttpTask;

const isHttpTask = (item: FlowYield): item is PendingHttpTask =>
  (item as PendingHttpTask).kind === 'http-task';

export interface CompileOptions extends HttpRuntimeOptions {}

export class SimulationCompiler {
  /**
   * Compiles a run without sending network requests. HTTP nodes appear as
   * preview steps and are sent when `compileSceneAsync` runs the scene.
   */
  static compileScene(scene: Scene): SimulationStepRecord[] {
    const steps: SimulationStepRecord[] = [];
    const generator = this.runScene(scene);
    let next = generator.next();
    while (!next.done) {
      const item = next.value;
      next = generator.next();
      if (!isHttpTask(item)) steps.push(item);
    }
    return steps;
  }

  /** Compiles a run and performs the HTTP request nodes in order. */
  static async compileSceneAsync(
    scene: Scene,
    options: CompileOptions = {}
  ): Promise<SimulationStepRecord[]> {
    const steps: SimulationStepRecord[] = [];
    const generator = this.runScene(scene, options);
    let next = generator.next();
    while (!next.done) {
      const item = next.value;
      if (isHttpTask(item)) {
        const result = await executeHttpRequest(item.request, options);
        next = generator.next(result);
        continue;
      }
      steps.push(item);
      next = generator.next();
    }
    return steps;
  }

  /** True when the scene has at least one HTTP request node. */
  static hasHttpNodes(scene: Scene): boolean {
    return scene.nodes.some((node) => node.type === 'http_request');
  }

  private static *runScene(
    scene: Scene,
    options: CompileOptions = {}
  ): Generator<FlowYield, void, HttpExecutionResult | undefined> {
    // 1. Initialize data store / entity state
    const initialEntityState: Record<string, Record<string, any>> = {};
    scene.nodes.forEach((node) => {
      if (node.type === 'data_store' || node.type === 'entity') {
        initialEntityState[node.id] = JSON.parse(JSON.stringify(node.state));
      }
    });

    const nodeMap = new Map<string, FlowNode>();
    scene.nodes.forEach((n) => nodeMap.set(n.id, n));

    const outgoingEdges = new Map<string, FlowEdge[]>();
    const incomingEdges = new Map<string, FlowEdge[]>();

    scene.edges.forEach((e) => {
      if (!outgoingEdges.has(e.sourceNodeId)) outgoingEdges.set(e.sourceNodeId, []);
      outgoingEdges.get(e.sourceNodeId)!.push(e);

      if (!incomingEdges.has(e.targetNodeId)) incomingEdges.set(e.targetNodeId, []);
      incomingEdges.get(e.targetNodeId)!.push(e);
    });

    // Universal engine supporting Start/End, Variables, Loops, Forks, Conditions, and Stores
    yield* this.runUniversalFlowchart(scene, initialEntityState, nodeMap, outgoingEdges, options);
  }

  /**
   * Check the model for common problems before running it.
   */
  static validateScene(scene: Scene): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const add = (issue: Omit<ValidationIssue, 'id'>) => {
      issues.push({ id: `issue-${issues.length}`, ...issue });
    };

    if (scene.nodes.length === 0) {
      add({ severity: 'warning', message: 'This model has no nodes yet. Add nodes from the left palette.' });
      return issues;
    }

    const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));
    const out = new Map<string, FlowEdge[]>();
    const inc = new Map<string, FlowEdge[]>();
    scene.edges.forEach((e) => {
      if (!nodeMap.has(e.sourceNodeId) || !nodeMap.has(e.targetNodeId)) return;
      out.set(e.sourceNodeId, [...(out.get(e.sourceNodeId) || []), e]);
      inc.set(e.targetNodeId, [...(inc.get(e.targetNodeId) || []), e]);
    });

    const isStartNode = (n: FlowNode) =>
      n.type === 'start_end' &&
      ((n as any).subType === 'start' ||
        (!(n as any).subType && n.title.toLowerCase().startsWith('start')));
    const isEndNode = (n: FlowNode) =>
      n.type === 'start_end' &&
      ((n as any).subType === 'end' ||
        (!(n as any).subType && n.title.toLowerCase().startsWith('end')));

    const starts = scene.nodes.filter(isStartNode);
    const ends = scene.nodes.filter(isEndNode);

    if (starts.length === 0) {
      add({ severity: 'warning', message: 'No start node. The run begins from nodes with no incoming edge.' });
    }
    if (ends.length === 0) {
      add({ severity: 'warning', message: 'No end node. Add a start/end node and set its subtype to End.' });
    }

    scene.nodes.forEach((node) => {
      const outgoing = out.get(node.id) || [];
      const incoming = inc.get(node.id) || [];

      if (!isEndNode(node) && outgoing.length === 0) {
        add({
          severity: 'warning',
          nodeId: node.id,
          message: `"${node.title}" has no outgoing edge, so the flow stops there.`,
        });
      }

      if (isEndNode(node) && outgoing.length > 0) {
        add({
          severity: 'warning',
          nodeId: node.id,
          message: `End node "${node.title}" has outgoing edges. The run stops at an end node.`,
        });
      }

      if (isStartNode(node) && incoming.length > 0) {
        add({
          severity: 'warning',
          nodeId: node.id,
          message: `Start node "${node.title}" has incoming edges.`,
        });
      }

      if (node.type === 'decision' || node.type === 'condition') {
        const rule = (node as any).ruleType || 'percentage_split';
        if (outgoing.length < 2) {
          add({
            severity: 'warning',
            nodeId: node.id,
            message: `Decision "${node.title}" needs two outgoing branches.`,
          });
        }
        const builtConditions = buildDecisionExpression((node as any).conditions);
        if (
          rule === 'binary_branch' &&
          !(node as any).conditionExpression &&
          !builtConditions &&
          outgoing.length > 0 &&
          !outgoing.some((e) => e.condition || e.isDefault)
        ) {
          add({
            severity: 'warning',
            nodeId: node.id,
            message: `Decision "${node.title}" has no condition. It always takes branch A.`,
          });
        }
      }

      if (node.type === 'http_request') {
        const config = nodeToConfig(node as HttpRequestNode);
        if (!config.url.trim()) {
          add({
            severity: 'error',
            nodeId: node.id,
            message: `HTTP node "${node.title}" has no URL.`,
          });
        } else if (!config.url.includes('{{')) {
          const safety = checkUrlSafety(config.url.trim());
          if (!safety.ok) {
            add({ severity: 'error', nodeId: node.id, message: `HTTP node "${node.title}": ${safety.reason}` });
          }
        }
        if (config.auth.mode !== 'none' && !(config.auth.credentialRef || '').trim()) {
          add({
            severity: 'warning',
            nodeId: node.id,
            message: `HTTP node "${node.title}" uses auth but has no credential reference.`,
          });
        }
        const secretHeader = config.headers.find(
          (entry) => entry.key && entry.enabled !== false && isSensitiveHeaderName(entry.key)
        );
        if (secretHeader) {
          add({
            severity: 'error',
            nodeId: node.id,
            message: `HTTP node "${node.title}" sets the "${secretHeader.key}" header directly. Use the Auth settings with a credential reference.`,
          });
        }
        if (config.bodyMode !== 'none' && (config.method === 'GET' || config.method === 'DELETE')) {
          add({
            severity: 'warning',
            nodeId: node.id,
            message: `HTTP node "${node.title}" is a ${config.method} request, so its body is ignored.`,
          });
        }
        if (
          config.responseVariable &&
          config.responseVariable !== 'response' &&
          !isValidVariableName(config.responseVariable)
        ) {
          add({
            severity: 'warning',
            nodeId: node.id,
            message: `HTTP node "${node.title}" uses an invalid response variable name. It falls back to "response".`,
          });
        }
      }

      if (node.type === 'loop' && outgoing.length < 2) {
        add({
          severity: 'warning',
          nodeId: node.id,
          message: `Loop "${node.title}" needs a continue edge and an exit edge.`,
        });
      }

      if (node.type === 'fork_join') {
        if ((node as any).subType === 'join') {
          if (incoming.length < 2) {
            add({
              severity: 'warning',
              nodeId: node.id,
              message: `Join "${node.title}" needs at least two incoming branches.`,
            });
          }
        } else if (outgoing.length < 2) {
          add({
            severity: 'warning',
            nodeId: node.id,
            message: `Fork "${node.title}" needs at least two outgoing branches.`,
          });
        }
      }
    });

    // Unreachable nodes
    const reachable = new Set<string>();
    const seeds = starts.length > 0 ? starts : scene.nodes.filter((n) => (inc.get(n.id) || []).length === 0);
    const walk = (id: string) => {
      if (reachable.has(id) || !nodeMap.has(id)) return;
      reachable.add(id);
      (out.get(id) || []).forEach((e) => walk(e.targetNodeId));
    };
    seeds.forEach((n) => walk(n.id));
    scene.nodes.forEach((n) => {
      if (!reachable.has(n.id)) {
        add({
          severity: 'warning',
          nodeId: n.id,
          message: `"${n.title}" is not connected to the flow.`,
        });
      }
    });

    // Validate declared variables
    const seenVars = new Map<string, string>();
    const checkVar = (decl: VariableDeclaration, sourceLabel: string, nodeId?: string) => {
      const name = (decl.name || '').trim();
      if (!name) {
        add({
          severity: 'warning',
          nodeId,
          message: `A variable declared in ${sourceLabel} has no name.`,
        });
        return;
      }
      if (!isValidVariableName(name)) {
        add({
          severity: 'warning',
          nodeId,
          message: `Variable "${name}" in ${sourceLabel} is invalid or uses a reserved name.`,
        });
        return;
      }
      if (seenVars.has(name)) {
        add({
          severity: 'warning',
          nodeId,
          message: `Variable "${name}" is declared in both ${seenVars.get(name)} and ${sourceLabel}.`,
        });
      } else {
        seenVars.set(name, sourceLabel);
      }
    };
    (scene.variables || []).forEach((v) => checkVar(v, 'scene inputs'));
    scene.nodes.forEach((n) => {
      if (n.type === 'input_output' && Array.isArray(n.declaredVariables)) {
        n.declaredVariables.forEach((v) => checkVar(v, `"${n.title}"`, n.id));
      }
    });

    return issues;
  }

  /**
   * Universal Flowchart Interpreter
   * Runs any user-built model from its graph, rules, and state updates.
   */
  private static *runUniversalFlowchart(
    scene: Scene,
    initialEntityState: Record<string, Record<string, any>>,
    nodeMap: Map<string, FlowNode>,
    outgoingEdges: Map<string, FlowEdge[]>,
    httpOptions: CompileOptions = {}
  ): Generator<FlowYield, void, HttpExecutionResult | undefined> {
    const steps: SimulationStepRecord[] = [];
    const state: Record<string, Record<string, any>> = JSON.parse(JSON.stringify(initialEntityState));
    const globalVars: Record<string, VariableValue> = buildInitialVars(scene);

    const incomingEdges = new Map<string, FlowEdge[]>();
    scene.edges.forEach((e) => {
      if (!nodeMap.has(e.sourceNodeId) || !nodeMap.has(e.targetNodeId)) return;
      const list = incomingEdges.get(e.targetNodeId) || [];
      list.push(e);
      incomingEdges.set(e.targetNodeId, list);
    });
    const outgoingOf = (nodeId: string) =>
      (outgoingEdges.get(nodeId) || []).filter((e) => nodeMap.has(e.targetNodeId));

    const isStartNode = (n: FlowNode) =>
      n.type === 'start_end' &&
      ((n as any).subType === 'start' ||
        (!(n as any).subType && n.title.toLowerCase().startsWith('start')));
    const isEndNode = (n: FlowNode) =>
      n.type === 'start_end' &&
      ((n as any).subType === 'end' ||
        (!(n as any).subType && n.title.toLowerCase().startsWith('end')));

    // Seeds: start nodes, or roots when there is no start node.
    const inDegree = new Map<string, number>();
    scene.nodes.forEach((n) => inDegree.set(n.id, 0));
    scene.edges.forEach((e) => {
      if (
        !e.isLoopBack &&
        nodeMap.has(e.sourceNodeId) &&
        nodeMap.has(e.targetNodeId) &&
        e.sourceNodeId !== e.targetNodeId
      ) {
        inDegree.set(e.targetNodeId, (inDegree.get(e.targetNodeId) || 0) + 1);
      }
    });

    const seeds: string[] = [];
    const pushSeed = (id: string) => {
      if (nodeMap.has(id) && !seeds.includes(id)) seeds.push(id);
    };
    const starts = scene.nodes.filter(isStartNode);
    const firstSeeds =
      starts.length > 0 ? starts : scene.nodes.filter((n) => (inDegree.get(n.id) || 0) === 0);
    firstSeeds.forEach((n) => pushSeed(n.id));

    // Include separate root components that the main flow cannot reach.
    const reachable = new Set<string>();
    const walk = (id: string) => {
      if (reachable.has(id) || !nodeMap.has(id)) return;
      reachable.add(id);
      outgoingOf(id).forEach((e) => walk(e.targetNodeId));
    };
    seeds.forEach((id) => walk(id));
    scene.nodes.forEach((n) => {
      if (!reachable.has(n.id) && (inDegree.get(n.id) || 0) === 0) {
        pushSeed(n.id);
        walk(n.id);
      }
    });

    if (seeds.length === 0) return;

    let queue: PendingToken[] = seeds.map((id) => ({ nodeId: id }));
    // Tokens from fork branches run together as a group. Each pass moves every
    // branch one node forward, so the canvas shows both paths moving at once.
    const parallelGroup: PendingToken[] = [];
    const loopCounters = new Map<string, number>();
    const joinArrivals = new Map<string, Map<string, PendingToken>>();
    const visitCounts = new Map<string, number>();
    const MAX_STEPS = 500;
    const MAX_VISITS_PER_NODE = 150;
    let stoppedReason: string | null = null;

    const makeToken = (t: PendingToken): TokenPacketData | undefined => {
      if (t.incomingEdgeId) {
        return {
          edgeId: t.incomingEdgeId,
          fromNodeId: t.fromNodeId || '',
          toNodeId: t.nodeId,
          amount: t.amount,
          label: t.label,
          color: '#0EA5E9',
        };
      }
      if (t.amount !== undefined || t.label) {
        return {
          edgeId: '',
          fromNodeId: t.fromNodeId || '',
          toNodeId: t.nodeId,
          amount: t.amount,
          label: t.label,
          color: '#0EA5E9',
        };
      }
      return undefined;
    };

    const makeVarsScope = (tokenVars?: Record<string, VariableValue>) => ({
      ...globalVars,
      ...(tokenVars || {}),
    });

    const recordVarMutation = (
      mutations: StateMutation[],
      varName: string,
      previous: VariableValue | undefined,
      next: VariableValue
    ) => {
      let deltaText: string;
      if (typeof previous === 'number' && typeof next === 'number') {
        const diff = round2(next - previous);
        deltaText = `${varName}: ${formatAmount(next)} (${diff >= 0 ? '+' : ''}${formatAmount(diff)})`;
      } else if (previous === undefined) {
        deltaText = `${varName} = ${valueToText(next)}`;
      } else {
        deltaText = `${varName}: ${valueToText(previous)} → ${valueToText(next)}`;
      }
      mutations.push({
        entityId: '__vars__',
        entityTitle: 'Variable',
        property: varName,
        previousValue: previous,
        newValue: next,
        deltaText,
      });
    };

    const applyDeclaredVariables = (
      node: FlowNode,
      token: PendingToken,
      iteration: number | undefined,
      mutations: StateMutation[],
      issues: ExecutionIssue[]
    ) => {
      if (node.type !== 'input_output' || !Array.isArray(node.declaredVariables)) return;
      if (!token.vars) token.vars = {};
      node.declaredVariables.forEach((decl) => {
        const name = (decl.name || '').trim();
        if (!name) return;
        if (!isValidVariableName(name)) {
          issues.push(
            makeExecutionIssue(
              'invalid_configuration',
              `Variable "${name}" skipped: invalid or reserved name.`
            )
          );
          return;
        }
        const previous =
          token.vars && Object.prototype.hasOwnProperty.call(token.vars, name)
            ? token.vars[name]
            : globalVars[name];
        let next: VariableValue;
        const expr = (decl.expression || '').trim();
        if (expr) {
          const result = evaluateExpression(expr, {
            state,
            vars: makeVarsScope(token.vars),
            token: { amount: token.amount, label: token.label },
            iteration,
          });
          if (!result.ok) {
            issues.push(
              makeExecutionIssue(
                'execution_error',
                `Variable "${name}" expression failed: ${result.error}.`
              )
            );
            next = coerceVariableValue(decl.type, decl.initialValue);
          } else {
            next = coerceVariableValue(decl.type, result.value);
          }
        } else {
          next = coerceVariableValue(decl.type, decl.initialValue);
        }
        token.vars![name] = next;
        globalVars[name] = next;
        if (previous !== next) {
          recordVarMutation(mutations, name, previous, next);
        }
      });
    };

    const resolveNodeValueAmount = (
      node: FlowNode,
      token: { amount?: number; label?: string; vars?: Record<string, VariableValue> },
      iteration: number | undefined,
      issues: ExecutionIssue[]
    ): number | undefined => {
      const expr = String((node as any).valueExpression || '').trim();
      if (expr) {
        const res = evaluateExpression(expr, {
          state,
          vars: makeVarsScope(token.vars),
          token,
          iteration,
        });
        if (res.ok) {
          const n = Number(res.value);
          if (Number.isFinite(n)) return round2(n);
          issues.push(
            makeExecutionIssue(
              'execution_error',
              `Value formula "${expr}" did not produce a number.`
            )
          );
        } else {
          issues.push(
            makeExecutionIssue(
              'execution_error',
              `Value formula "${expr}" failed: ${res.error}.`
            )
          );
        }
      }
      if (
        node.type !== 'input_output' &&
        (node as any).valueAmount !== undefined &&
        (node as any).valueAmount !== null &&
        (node as any).valueAmount !== ''
      ) {
        return Number((node as any).valueAmount);
      }
      return token.amount;
    };

    const applyAssignments = (
      node: FlowNode,
      token: { amount?: number; label?: string; vars?: Record<string, VariableValue> },
      iteration: number | undefined,
      mutations: StateMutation[],
      issues: ExecutionIssue[]
    ) => {
      (node.assignments || []).forEach((assignment) => {
        const rawTarget = (assignment.target || '').trim();
        if (!rawTarget) return;

        // Variable assignment: either bare identifier ("tax") or "vars.tax"
        const isVarTarget = rawTarget.startsWith('vars.') || !rawTarget.replace(/^state\./, '').includes('.');
        if (isVarTarget) {
          const varName = rawTarget.startsWith('vars.') ? rawTarget.slice(5).trim() : rawTarget;
          if (!isValidVariableName(varName)) {
            issues.push(
              makeExecutionIssue(
                'invalid_configuration',
                `Update skipped: "${rawTarget}" is not a valid variable name.`
              )
            );
            return;
          }
          const varsScope = makeVarsScope(token.vars);
          const result = evaluateExpression(assignment.expression || '', {
            state,
            vars: varsScope,
            token,
            iteration,
            extra: { value: token.amount ?? 0 },
          });
          if (!result.ok) {
            issues.push(
              makeExecutionIssue('execution_error', `Update ${varName} failed: ${result.error}.`)
            );
            return;
          }
          const previous = varsScope[varName];
          const next = result.value;
          if (!token.vars) token.vars = {};
          token.vars[varName] = next;
          globalVars[varName] = next;
          if (previous !== next) {
            recordVarMutation(mutations, varName, previous, next);
          }
          return;
        }

        const target = rawTarget.replace(/^state\./, '');
        const dot = target.indexOf('.');
        if (dot <= 0 || dot === target.length - 1) {
          issues.push(
            makeExecutionIssue(
              'invalid_configuration',
              `Update skipped: target "${assignment.target}" must be a variable name or nodeId.field.`
            )
          );
          return;
        }
        const storeId = target.slice(0, dot);
        const field = target.slice(dot + 1);
        const store = state[storeId];
        if (!store) {
          issues.push(
            makeExecutionIssue(
              'invalid_configuration',
              `Update skipped: no data store with id "${storeId}".`
            )
          );
          return;
        }
        const extra: Record<string, VariableValue> = {
          balance: typeof store.balance === 'number' ? store.balance : Number(store.balance ?? 0),
          value: token.amount ?? 0,
        };
        Object.keys(store).forEach((key) => {
          const v = store[key];
          if (
            (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') &&
            !Object.prototype.hasOwnProperty.call(extra, key)
          ) {
            extra[key] = v;
          }
        });
        const result = evaluateExpression(assignment.expression || '', {
          state,
          vars: makeVarsScope(token.vars),
          token,
          iteration,
          extra,
        });
        if (!result.ok) {
          issues.push(
            makeExecutionIssue(
              'execution_error',
              `Update ${assignment.target} failed: ${result.error}.`
            )
          );
          return;
        }
        const previous = store[field];
        const next = result.value;
        if (previous === next) return;
        store[field] = next;
        let deltaText: string;
        if (field === 'balance' && typeof previous === 'number' && typeof next === 'number') {
          const diff = round2(next - previous);
          deltaText = `${diff >= 0 ? '+' : ''}${formatAmount(diff)}`;
        } else {
          deltaText = `${field}: ${valueToText(previous ?? 'empty')} → ${valueToText(next)}`;
        }
        mutations.push({
          entityId: storeId,
          entityTitle: nodeMap.get(storeId)?.title || storeId,
          property: field,
          previousValue: previous,
          newValue: next,
          deltaText,
        });
      });
    };

    const pickBranchEdge = (
      edges: FlowEdge[],
      ports: string[],
      label: string | undefined,
      fallbackIndex: number
    ): FlowEdge | undefined => {
      const byPort = edges.find((e) => ports.includes(e.sourcePort));
      if (byPort) return byPort;
      if (label) {
        const byLabel = edges.find(
          (e) => e.label && e.label.trim().toLowerCase() === label.trim().toLowerCase()
        );
        if (byLabel) return byLabel;
      }
      return edges[fallbackIndex];
    };

    const uniqueByTarget = (list: FlowEdge[]): FlowEdge[] => {
      const seen = new Set<string>();
      return list.filter((e) => {
        if (seen.has(e.targetNodeId)) return false;
        seen.add(e.targetNodeId);
        return true;
      });
    };

    const guardedEdges = (
      edges: FlowEdge[],
      token: { amount?: number; label?: string; vars?: Record<string, VariableValue> },
      iteration: number | undefined,
      issues: ExecutionIssue[]
    ): FlowEdge[] => {
      if (!edges.some((e) => e.condition || e.isDefault)) return uniqueByTarget(edges);
      const ctx = { state, vars: makeVarsScope(token.vars), token, iteration };
      const matched: FlowEdge[] = [];
      edges.forEach((e) => {
        if (!e.condition) return;
        const res = evaluateExpression(e.condition, ctx);
        if (!res.ok) {
          issues.push(
            makeExecutionIssue(
              'failed_condition',
              `Edge "${e.label || e.id}" condition failed: ${res.error}.`
            )
          );
          return;
        }
        if (truthy(res.value)) matched.push(e);
      });
      if (matched.length > 0) return uniqueByTarget(matched);
      const fallback = edges.find((e) => e.isDefault) || edges.find((e) => !e.condition);
      return fallback ? [fallback] : [];
    };

    while (queue.length > 0 || parallelGroup.length > 0) {
      if (steps.length >= MAX_STEPS) break;

      let wave: PendingToken[];
      const fromParallelGroup = parallelGroup.length > 0;
      if (fromParallelGroup) {
        wave = parallelGroup.splice(0, parallelGroup.length);
      } else {
        wave = [queue.shift()!];
      }

      // Join nodes wait until all incoming branches arrive.
      const ready: PendingToken[] = [];
      for (const incoming of wave) {
        const target = nodeMap.get(incoming.nodeId);
        if (!target) continue;
        if (target.type === 'fork_join' && (target as any).subType === 'join') {
          const required = (incomingEdges.get(target.id) || []).filter((e) => !e.isLoopBack);
          if (required.length > 1 && incoming.incomingEdgeId) {
            const arrived = joinArrivals.get(target.id) || new Map<string, PendingToken>();
            arrived.set(incoming.incomingEdgeId, incoming);
            joinArrivals.set(target.id, arrived);
            if (!required.every((e) => arrived.has(e.id))) continue;
            const amounts = [...arrived.values()]
              .map((t) => t.amount)
              .filter((a): a is number => typeof a === 'number' && Number.isFinite(a));
            const mergedVars: Record<string, VariableValue> = {};
            for (const arrivedToken of arrived.values()) {
              if (arrivedToken.vars) Object.assign(mergedVars, arrivedToken.vars);
            }
            const arrivalTokens = [...arrived.values()]
              .map((arrivedToken) => makeToken(arrivedToken))
              .filter((arrivedToken): arrivedToken is TokenPacketData => Boolean(arrivedToken));
            ready.push({
              ...incoming,
              amount:
                amounts.length > 0 ? round2(amounts.reduce((a, b) => a + b, 0)) : incoming.amount,
              vars: Object.keys(mergedVars).length > 0 ? mergedVars : incoming.vars,
              arrivalTokens: arrivalTokens.length > 1 ? arrivalTokens : undefined,
            });
            joinArrivals.delete(target.id);
            continue;
          }
        }
        ready.push(incoming);
      }
      if (ready.length === 0) continue;

      const waveVisits: ParallelVisit[] = [];
      const waveParallelNext: PendingToken[] = [];
      let stopNow = false;
      const waveStartedAt = nowMs();

      for (const token of ready) {
      const node = nodeMap.get(token.nodeId);
      if (!node) continue;

      const visits = (visitCounts.get(node.id) || 0) + 1;
      visitCounts.set(node.id, visits);
      if (visits > MAX_VISITS_PER_NODE) {
        stoppedReason = `"${node.title}" ran more than ${MAX_VISITS_PER_NODE} times. Check for a loop that cannot exit.`;
        stopNow = true;
        break;
      }

      const nodeStartedAt = nowMs();
      token.vars = token.vars ? { ...token.vars } : {};
      const incomingToken = { amount: token.amount, label: token.label, vars: token.vars };
      const mutations: StateMutation[] = [];
      const issues: ExecutionIssue[] = [];
      let conditionEvaluation: ConditionEvaluation | undefined;
      const inputValues: Record<string, any> = {};
      if (token.amount !== undefined) inputValues.amount = token.amount;
      if (token.label !== undefined) inputValues.label = token.label;
      if (token.iteration !== undefined) inputValues.iteration = token.iteration;
      if (token.vars && Object.keys(token.vars).length > 0) {
        inputValues.variables = { ...token.vars };
      }
      let summary = node.title;
      let detail = node.description || '';
      const outputValues: Record<string, any> = {};
      let branchTaken: SimulationStepRecord['branchTaken'];
      let iterationNumber: number | undefined = token.iteration;
      let outAmount: number | undefined = token.amount;
      const dispatches: PendingToken[] = [];

      const edgeToken = (
        edge: FlowEdge,
        amount: number | undefined,
        branch: SimulationStepRecord['branchTaken'],
        iteration: number | undefined
      ): PendingToken => ({
        nodeId: edge.targetNodeId,
        incomingEdgeId: edge.id,
        fromNodeId: node.id,
        amount,
        label: edge.label,
        branch,
        iteration,
        vars: token.vars ? { ...token.vars } : undefined,
      });

      if (node.type === 'start_end') {
        if (isEndNode(node)) {
          summary = `End: ${node.title}`;
          detail = `End boundary reached.${
            (node as any).stateConstraint ? ` Post-condition: ${(node as any).stateConstraint}` : ''
          }`;
        } else {
          summary = `Start: ${node.title}`;
          detail = `Start boundary.${
            (node as any).stateConstraint ? ` Pre-condition: ${(node as any).stateConstraint}` : ''
          }`;
          outgoingOf(node.id).forEach((e) =>
            dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber))
          );
        }
      } else if (node.type === 'process' || node.type === 'action') {
        outAmount = resolveNodeValueAmount(node, incomingToken, iterationNumber, issues);
        const procToken = { amount: outAmount ?? token.amount, label: token.label, vars: token.vars };
        applyAssignments(node, procToken, iterationNumber, mutations, issues);
        const unit = node.unit || (node as any).currency || '';
        summary = `Process: ${node.title}${
          outAmount !== undefined ? ` (${formatAmount(outAmount)}${unit})` : ''
        }`;
        detail = node.description || 'Runs the process and passes its data to the next node.';
        guardedEdges(outgoingOf(node.id), procToken, iterationNumber, issues).forEach((e) =>
          dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber))
        );
      } else if (node.type === 'input_output') {
        applyDeclaredVariables(node, token, iterationNumber, mutations, issues);
        const ioVarsToken = { amount: token.amount, label: token.label, vars: token.vars };
        outAmount = resolveNodeValueAmount(node, ioVarsToken, iterationNumber, issues);
        const ioToken = { amount: outAmount ?? token.amount, label: token.label, vars: token.vars };
        applyAssignments(node, ioToken, iterationNumber, mutations, issues);
        const isOutput = (node as any).ioType === 'output';
        const unit = node.unit || (node as any).currency || '';
        const templateCtx = {
          state,
          vars: makeVarsScope(token.vars),
          token: ioToken,
          iteration: iterationNumber,
        };
        const rawTemplate = String((node as any).outputTemplate || '').trim();
        const renderedOutput = rawTemplate ? interpolateTemplate(rawTemplate, templateCtx) : '';
        const renderedDesc = node.description ? interpolateTemplate(node.description, templateCtx) : '';
        summary = renderedOutput
          ? `${isOutput ? 'Output' : 'Input'}: ${renderedOutput}`
          : `${isOutput ? 'Output' : 'Input'}: ${node.title}${
              outAmount !== undefined ? ` (${formatAmount(outAmount)}${unit})` : ''
            }`;
        detail = renderedDesc || (renderedOutput ? `${node.title}` : 'External data enters or leaves the flow here.');
        guardedEdges(outgoingOf(node.id), ioToken, iterationNumber, issues).forEach((e) =>
          dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber))
        );
      } else if (node.type === 'data_store' || node.type === 'entity') {
        const store = state[node.id];
        if (store) {
          // A store with explicit state updates controls its own fields.
          // Without state updates, the incoming token amount is added to balance.
          const hasStateUpdates = (node.assignments || []).length > 0;
          if (
            !hasStateUpdates &&
            typeof token.amount === 'number' &&
            Number.isFinite(token.amount) &&
            token.amount !== 0
          ) {
            const prev = Number(store.balance ?? 0);
            const next = round2(prev + token.amount);
            store.balance = next;
            mutations.push({
              entityId: node.id,
              entityTitle: node.title,
              property: 'balance',
              previousValue: prev,
              newValue: next,
              deltaText: `${token.amount >= 0 ? '+' : ''}${formatAmount(token.amount)}`,
            });
          }
          applyAssignments(node, incomingToken, iterationNumber, mutations, issues);
          const storeCtx = {
            state,
            vars: makeVarsScope(token.vars),
            token: incomingToken,
            iteration: iterationNumber,
          };
          const storeSummarySuffix = (() => {
            if (store.balance !== undefined) {
              return ` → balance ${formatAmount(Number(store.balance))}`;
            }
            const preview = Object.entries(store)
              .filter(
                ([k, v]) =>
                  !['currency', 'unit', 'metadata'].includes(k) &&
                  (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean')
              )
              .slice(0, 2)
              .map(([k, v]) => `${k}=${valueToText(v as VariableValue)}`)
              .join(', ');
            return preview ? ` → ${preview}` : '';
          })();
          summary = `Data store: ${node.title}${storeSummarySuffix}`;
          detail = node.description
            ? interpolateTemplate(node.description, storeCtx)
            : 'Persists the incoming data in this store.';
        } else {
          summary = `Data store: ${node.title}`;
        }
        guardedEdges(outgoingOf(node.id), incomingToken, iterationNumber, issues).forEach((e) =>
          dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber))
        );
      } else if (node.type === 'http_request') {
        const httpNode = node as HttpRequestNode;
        const config = nodeToConfig(httpNode);
        const prepared = buildHttpRequest(
          httpNode,
          config,
          { state, vars: makeVarsScope(token.vars), token: incomingToken, iteration: iterationNumber },
          httpOptions
        );

        let httpResult: HttpExecutionResult | undefined;
        if (prepared.ok) {
          httpResult = yield {
            kind: 'http-task',
            nodeId: node.id,
            config,
            request: prepared.request,
          };
        }

        const responseVariable = prepared.ok
          ? prepared.request.responseVariable
          : config.responseVariable || 'response';

        if (!prepared.ok) {
          // A request that cannot be built or is blocked never runs, so the step fails.
          issues.push({
            severity: 'error',
            category: 'invalid_configuration',
            message: prepared.error.message,
          });
          summary = `HTTP ${config.method}: not sent`;
          detail = prepared.error.message;
          outputValues.executed = false;
        } else if (!httpResult) {
          summary = `HTTP ${config.method} ${prepared.request.displayUrl}`;
          detail = 'Preview only. This request is sent when the simulation starts.';
          outputValues.executed = false;
          outputValues.url = prepared.request.displayUrl;
        } else {
          const responseValue: Record<string, any> = {
            status: httpResult.status ?? 0,
            ok: httpResult.ok,
            statusText: httpResult.statusText,
            durationMs: httpResult.durationMs,
            headers: httpResult.headers,
            body: httpResult.body,
            mocked: httpResult.mocked,
          };
          if (httpResult.error) responseValue.error = httpResult.error.message;
          if (!token.vars) token.vars = {};
          token.vars[responseVariable] = responseValue;
          globalVars[responseVariable] = responseValue;
          mutations.push({
            entityId: '__vars__',
            entityTitle: 'HTTP response',
            property: responseVariable,
            previousValue: undefined,
            newValue: responseValue,
            deltaText:
              httpResult.status === null
                ? `${responseVariable}.status = none`
                : `${responseVariable}.status = ${httpResult.status} (${httpResult.durationMs} ms)`,
          });

          if (httpResult.error) {
            issues.push(makeExecutionIssue('execution_error', `HTTP ${config.method} ${prepared.request.displayUrl}: ${httpResult.error.message}`));
          } else if (httpResult.status !== null && httpResult.status >= 400) {
            issues.push({
              severity: prepared.request.failOnHttpError ? 'error' : 'warning',
              category: 'execution_error',
              message: `HTTP ${httpResult.status} from ${prepared.request.displayUrl}.`,
            });
          }

          summary = `HTTP ${config.method} → ${httpResult.status ?? 'no response'}${
            httpResult.mocked ? ' (mock)' : ''
          }`;
          detail = `${prepared.request.displayUrl} · ${httpResult.durationMs} ms${
            httpResult.error ? ` · ${httpResult.error.message}` : ''
          }`;
          outputValues.executed = true;
          outputValues.status = httpResult.status;
          outputValues.durationMs = httpResult.durationMs;
          outputValues.mocked = httpResult.mocked;
          outputValues.requestUrl = prepared.request.displayUrl;
          outputValues.responseVariable = responseVariable;
        }

        guardedEdges(outgoingOf(node.id), incomingToken, iterationNumber, issues).forEach((e) =>
          dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber))
        );
      } else if (node.type === 'decision' || node.type === 'condition') {
        const edges = outgoingOf(node.id);
        const rule = (node as any).ruleType || 'percentage_split';
        applyAssignments(node, incomingToken, iterationNumber, mutations, issues);

        if (rule === 'percentage_split') {
          let pctA = Number((node as any).splitPercentageA ?? 50);
          const pctExpr = String((node as any).splitPercentageAExpression || '').trim();
          if (pctExpr) {
            const pctRes = evaluateExpression(pctExpr, {
              state,
              vars: makeVarsScope(token.vars),
              token: incomingToken,
              iteration: iterationNumber,
            });
            if (pctRes.ok) {
              const n = Number(pctRes.value);
              if (Number.isFinite(n)) pctA = Math.max(0, Math.min(100, n));
              else issues.push(makeExecutionIssue('failed_condition', `Split % formula "${pctExpr}" did not produce a number.`));
            } else {
              issues.push(makeExecutionIssue('failed_condition', `Split % formula "${pctExpr}" failed: ${pctRes.error}.`));
            }
          }
          const pctB = pctExpr ? round2(100 - pctA) : Number((node as any).splitPercentageB ?? 100 - pctA);
          const edgeA = pickBranchEdge(
            edges,
            ['out_a', 'out_true'],
            (node as any).branchALabel,
            0
          );
          const edgeB = pickBranchEdge(
            edges,
            ['out_b', 'out_false'],
            (node as any).branchBLabel,
            1
          );
          const base = typeof token.amount === 'number' ? token.amount : undefined;
          const amountA = base !== undefined ? round2((base * pctA) / 100) : undefined;
          const amountB = base !== undefined ? round2((base * pctB) / 100) : undefined;
          if (edgeA) dispatches.push(edgeToken(edgeA, amountA, 'A', iterationNumber));
          if (edgeB) dispatches.push(edgeToken(edgeB, amountB, 'B', iterationNumber));
          branchTaken = 'A';
          conditionEvaluation = {
            ruleType: 'percentage_split',
            expression: `split ${pctA}% / ${pctB}%`,
            outcomeText: `Splits the payload across branch A (${pctA}%) and branch B (${pctB}%)`,
            branchTaken: 'A',
            branchLabel: edgeA?.label || nodeMap.get(edgeA?.targetNodeId || '')?.title,
          };
          summary = `Split ${pctA}% / ${pctB}%: ${node.title}`;
          detail =
            base !== undefined
              ? `Splits ${formatAmount(base)} into ${formatAmount((base * pctA) / 100)} (A) and ${formatAmount(
                  (base * pctB) / 100
                )} (B).`
              : 'No amount to split. Both branches run with the same payload.';
        } else if (
          rule === 'multi_way' ||
          (!(node as any).conditionExpression &&
            !buildDecisionExpression((node as any).conditions) &&
            edges.some((e) => e.condition || e.isDefault))
        ) {
          const chosen = guardedEdges(edges, incomingToken, iterationNumber, issues)[0];
          if (chosen) {
            const isCondition = Boolean(chosen.condition);
            branchTaken = isCondition ? 'true' : 'default';
            dispatches.push(
              edgeToken(chosen, outAmount, branchTaken, iterationNumber)
            );
            summary = `Decision: ${node.title} → ${chosen.label || nodeMap.get(chosen.targetNodeId)?.title || 'next'}`;
            detail = isCondition
              ? `Edge condition "${chosen.condition}" matched.`
              : 'No condition matched. Took the default edge.';
            conditionEvaluation = {
              ruleType: rule,
              expression: chosen.condition || chosen.label || 'default edge',
              result: isCondition ? true : undefined,
              outcomeText: isCondition
                ? `Condition matched → took "${chosen.label || nodeMap.get(chosen.targetNodeId)?.title || 'next'}"`
                : 'No condition matched → took the default edge',
              branchTaken,
              branchLabel: chosen.label || nodeMap.get(chosen.targetNodeId)?.title,
            };
          } else {
            summary = `Decision: ${node.title}`;
            detail = 'No branch condition matched and no default edge exists.';
            issues.push(
              makeExecutionIssue(
                'invalid_configuration',
                'No branch condition matched and no default edge exists.'
              )
            );
            conditionEvaluation = {
              ruleType: rule,
              expression:
                edges
                  .map((e) => (e.condition ? `[${e.label || 'edge'}] ${e.condition}` : e.isDefault ? '[default]' : ''))
                  .filter(Boolean)
                  .join(' · ') || '(no edge conditions)',
              outcomeText: 'No branch condition matched and no default edge exists',
            };
          }
        } else {
          let result = false;
          let conditionText = '';
          let conditionError: string | undefined;
          const structuredCondition = buildDecisionExpression((node as any).conditions);
          const effectiveExpr = structuredCondition || String((node as any).conditionExpression || '').trim();
          if (effectiveExpr) {
            conditionText = effectiveExpr;
            const res = evaluateExpression(conditionText, {
              state,
              vars: makeVarsScope(token.vars),
              token: incomingToken,
              iteration: iterationNumber,
            });
            if (res.ok) {
              result = truthy(res.value);
            } else {
              conditionError = res.error;
              issues.push(makeExecutionIssue('failed_condition', `Condition "${conditionText}" failed: ${res.error}.`));
            }
          } else if (rule === 'threshold') {
            const varName = String((node as any).thresholdVariable || 'token.amount');
            const op = String((node as any).thresholdOperator || '>=');
            const valExpr = String((node as any).thresholdValueExpression || '').trim();
            const rhs = valExpr ? `(${valExpr})` : String(Number((node as any).thresholdValue ?? 0));
            conditionText = `${varName} ${op} ${rhs}`;
            const res = evaluateExpression(conditionText, {
              state,
              vars: makeVarsScope(token.vars),
              token: incomingToken,
              iteration: iterationNumber,
              extra: { iteration: iterationNumber ?? 0 },
            });
            if (res.ok) {
              result = truthy(res.value);
            } else {
              conditionError = res.error;
              issues.push(makeExecutionIssue('failed_condition', `Threshold "${conditionText}" failed: ${res.error}.`));
            }
          } else {
            issues.push(makeExecutionIssue('invalid_configuration', 'No condition set. Took the true branch.'));
            result = true;
          }

          const edge = pickBranchEdge(
            edges,
            result ? ['out_true', 'out_a'] : ['out_false', 'out_b'],
            result ? (node as any).trueBranchLabel : (node as any).falseBranchLabel,
            result ? 0 : 1
          );
          branchTaken = result ? 'true' : 'false';
          if (edge) dispatches.push(edgeToken(edge, outAmount, branchTaken, iterationNumber));
          summary = `${result ? 'True' : 'False'}: ${node.title}`;
          detail = `${conditionText || 'No condition'} → ${result ? 'true' : 'false'}.`;
          const branchLabel = edge?.label || nodeMap.get(edge?.targetNodeId || '')?.title;
          conditionEvaluation = {
            ruleType: rule,
            expression: conditionText || '(no condition)',
            result,
            outcomeText: conditionError
              ? `Condition could not be evaluated; fell back to ${result ? 'TRUE' : 'FALSE'}${
                  branchLabel ? ` (${branchLabel})` : ''
                }`
              : `${result ? 'TRUE' : 'FALSE'} branch selected${
                  branchLabel ? ` → ${branchLabel}` : ''
                }`,
            branchTaken,
            branchLabel,
            error: conditionError,
          };
        }
      } else if (node.type === 'loop') {
        const edges = outgoingOf(node.id);
        let continueEdge = edges.find(
          (e) =>
            e.sourcePort === 'loop_continue' ||
            e.sourcePort === 'out_a' ||
            e.sourcePort === 'out_true'
        );
        let exitEdge = edges.find(
          (e) =>
            e.sourcePort === 'loop_exit' ||
            e.sourcePort === 'out_b' ||
            e.sourcePort === 'out_false'
        );
        if (!continueEdge) continueEdge = edges.find((e) => e !== exitEdge);
        if (!exitEdge) exitEdge = edges.find((e) => e !== continueEdge);

        let maxIterations = Math.max(1, Number((node as any).maxIterations ?? 1));
        const maxExpr = String((node as any).maxIterationsExpression || '').trim();
        if (maxExpr) {
          const maxRes = evaluateExpression(maxExpr, {
            state,
            vars: makeVarsScope(token.vars),
            token: incomingToken,
            iteration: loopCounters.get(node.id) || 0,
          });
          if (maxRes.ok) {
            const n = Math.floor(Number(maxRes.value));
            if (Number.isFinite(n) && n >= 0) maxIterations = Math.max(0, n);
            else issues.push(makeExecutionIssue('failed_condition', `Max iterations formula "${maxExpr}" did not produce a valid number.`));
          } else {
            issues.push(makeExecutionIssue('failed_condition', `Max iterations formula "${maxExpr}" failed: ${maxRes.error}.`));
          }
        }
        const completedIterations = loopCounters.get(node.id) || 0;
        const nextIteration = completedIterations + 1;
        iterationNumber = nextIteration;
        let shouldExit = nextIteration > maxIterations;
        let conditionNote = '';
        const rawVar = String((node as any).loopVariable || '').trim();
        const varName =
          /^[A-Za-z_][A-Za-z0-9_]*$/.test(rawVar) &&
          !['iteration', 'amount', 'balance', 'value', 'true', 'false', 'token', 'state', 'vars'].includes(
            rawVar
          )
            ? rawVar
            : '';
        const loopVars: Record<string, VariableValue> = { ...(token.vars || {}) };
        if (varName) loopVars[varName] = nextIteration;
        const condition = String((node as any).loopCondition || '').trim();
        let loopConditionResult: boolean | undefined;
        let loopConditionError: string | undefined;
        if (!shouldExit && condition) {
          const res = evaluateExpression(condition, {
            state,
            vars: makeVarsScope(loopVars),
            token: incomingToken,
            iteration: nextIteration,
            extra: { iteration: nextIteration },
          });
          if (res.ok) {
            const exitNow = truthy(res.value);
            loopConditionResult = exitNow;
            conditionNote = `Exit condition "${condition}" → ${exitNow ? 'true' : 'false'} at check ${nextIteration}; ${completedIterations} body iterations completed.`;
            shouldExit = exitNow;
          } else {
            loopConditionError = res.error;
            conditionNote = `Exit condition "${condition}" is not an expression and was ignored. Iteration limit applies.`;
            issues.push(makeExecutionIssue('invalid_configuration', conditionNote));
          }
        } else if (!condition && !shouldExit) {
          // No explicit condition: the loop runs until maxIterations is reached.
          loopConditionResult = undefined;
        }

        if (shouldExit) {
          loopCounters.delete(node.id);
          iterationNumber = completedIterations;
          const exitVars: Record<string, VariableValue> = { ...(token.vars || {}) };
          if (varName) {
            exitVars[varName] = completedIterations;
            globalVars[varName] = completedIterations;
          }
          branchTaken = 'loop_exit';
          if (exitEdge) {
            const exitToken = edgeToken(exitEdge, outAmount, 'loop_exit', completedIterations);
            exitToken.vars = exitVars;
            dispatches.push(exitToken);
          }
          const completedLabel = `${completedIterations} body iteration${completedIterations === 1 ? '' : 's'}`;
          summary = `Loop exit: ${node.title} (completed ${completedLabel})`;
          detail =
            conditionNote ||
            `Max iterations (${maxIterations}) reached after ${completedLabel}.`;
          conditionEvaluation = {
            ruleType: 'loop',
            expression: condition || `max iterations (${maxIterations})`,
            result: loopConditionResult ?? (condition ? undefined : true),
            outcomeText:
              conditionNote ||
              `Max iterations (${maxIterations}) reached after ${completedLabel} → exit loop`,
            branchTaken,
            branchLabel: exitEdge?.label,
            error: loopConditionError,
          };
        } else {
          loopCounters.set(node.id, nextIteration);
          if (varName) globalVars[varName] = nextIteration;
          if (continueEdge) {
            branchTaken = 'loop_body';
            const bodyToken = edgeToken(continueEdge, outAmount, 'loop_body', nextIteration);
            bodyToken.vars = loopVars;
            dispatches.push(bodyToken);
          }
          summary = `Loop iteration ${nextIteration} of ${maxIterations}: ${node.title}`;
          detail =
            conditionNote ||
            `Runs the loop body. Iteration ${nextIteration} of ${maxIterations}.`;
          conditionEvaluation = {
            ruleType: 'loop',
            expression: condition || `max iterations (${maxIterations})`,
            result: loopConditionResult,
            outcomeText:
              conditionNote ||
              `Continue loop (iteration ${nextIteration} of ${maxIterations})`,
            branchTaken,
            branchLabel: continueEdge?.label,
            error: loopConditionError,
          };
        }
      } else if (node.type === 'fork_join') {
        const edges = outgoingOf(node.id);
        if ((node as any).subType === 'join') {
          const branches = (incomingEdges.get(node.id) || []).filter((e) => !e.isLoopBack).length;
          summary = `Join: ${node.title}`;
          detail = `All ${branches} branches arrived. The flow continues as one path.`;
          edges.forEach((e) => dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber)));
        } else {
          summary = `Fork: ${node.title}`;
          detail = `Splits into ${edges.length} parallel branches${
            token.amount !== undefined ? ` carrying ${formatAmount(token.amount)}` : ''
          }.`;
          if (edges.length >= 2) branchTaken = 'parallel';
          edges.forEach((e) => dispatches.push(edgeToken(e, outAmount, 'parallel', iterationNumber)));
        }
      } else {
        // Actor or unknown node type: pass the token through.
        applyAssignments(node, incomingToken, iterationNumber, mutations, issues);
        summary = node.title;
        detail = node.description || `Runs "${node.title}".`;
        guardedEdges(outgoingOf(node.id), incomingToken, iterationNumber, issues).forEach((e) =>
          dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber))
        );
      }

      const durationMs = nowMs() - nodeStartedAt;
      if (outAmount !== undefined) outputValues.amount = outAmount;
      if (iterationNumber !== undefined) outputValues.iteration = iterationNumber;
      if (dispatches.length > 0) {
        outputValues.nextSteps = dispatches.map((d) => ({
          nodeId: d.nodeId,
          title: nodeMap.get(d.nodeId)?.title || d.nodeId,
          ...(d.label ? { label: d.label } : {}),
          ...(d.branch ? { branch: d.branch } : {}),
          ...(d.amount !== undefined ? { amount: d.amount } : {}),
        }));
      }

      waveVisits.push({
        nodeId: node.id,
        nodeTitle: node.title,
        nodeType: node.type,
        edgeTraversedId: token.incomingEdgeId,
        branchTaken,
        iterationNumber,
        token: makeToken(token),
        arrivalTokens: token.arrivalTokens,
        summary,
        detail: [detail, ...issues.map((issue) => issue.message)].filter(Boolean).join(' '),
        mutations,
        activeSwimlaneId: node.swimlaneId,
        status: deriveExecutionStatus(issues),
        inputValues: Object.keys(inputValues).length > 0 ? inputValues : undefined,
        outputValues: Object.keys(outputValues).length > 0 ? outputValues : undefined,
        issues,
        conditionEvaluation,
        durationMs,
      });

      const isForkNode =
        node.type === 'fork_join' && (node as any).subType !== 'join' && dispatches.length >= 2;
      if (isForkNode || fromParallelGroup || ready.length > 1) {
        dispatches.forEach((t) => waveParallelNext.push(t));
      } else {
        dispatches.forEach((t) => queue.push(t));
      }
      }

      if (stopNow) break;

      if (waveVisits.length > 0) {
        const primary = waveVisits[0];
        const isParallelWave = waveVisits.length > 1;
        const stepIssues = waveVisits.reduce<ExecutionIssue[]>(
          (all, v) => all.concat(v.issues || []),
          []
        );
        const arrivalTokens = waveVisits.reduce<TokenPacketData[]>(
          (all, v) => (v.arrivalTokens ? all.concat(v.arrivalTokens) : all),
          []
        );
        const emittedStep: SimulationStepRecord = {
          stepIndex: steps.length,
          nodeId: primary.nodeId,
          nodeTitle: primary.nodeTitle,
          nodeType: primary.nodeType,
          edgeTraversedId: primary.edgeTraversedId,
          branchTaken: primary.branchTaken,
          iterationNumber: primary.iterationNumber,
          token: primary.token,
          arrivalTokens: arrivalTokens.length > 1 ? arrivalTokens : undefined,
          parallelSteps: isParallelWave ? waveVisits : undefined,
          summary: isParallelWave
            ? `Parallel: ${waveVisits.map((v) => v.summary).join(' | ')}`
            : primary.summary,
          detail: isParallelWave
            ? waveVisits.map((v) => v.detail).filter(Boolean).join(' ')
            : primary.detail,
          mutations: waveVisits.reduce<StateMutation[]>((all, v) => all.concat(v.mutations), []),
          entitySnapshot: JSON.parse(JSON.stringify(state)),
          variablesSnapshot: { ...globalVars },
          activeSwimlaneId: primary.activeSwimlaneId,
          status: deriveExecutionStatus(stepIssues),
          inputValues: primary.inputValues,
          outputValues: primary.outputValues,
          issues: stepIssues,
          conditionEvaluation: primary.conditionEvaluation,
          durationMs: nowMs() - waveStartedAt,
        };
        steps.push(emittedStep);
        yield emittedStep;
      }

      if (waveParallelNext.length > 0) {
        if (waveParallelNext.length > 1 || fromParallelGroup || ready.length > 1) {
          parallelGroup.push(...waveParallelNext);
        } else {
          queue.push(...waveParallelNext);
        }
      }
    }

    // A join holds its tokens until every incoming edge arrives. If the run ends
    // with tokens still held, some branch can never arrive: say so.
    const stalledJoins = [...joinArrivals.keys()];

    if (queue.length > 0 || parallelGroup.length > 0 || stoppedReason || stalledJoins.length > 0) {
      const last = nodeMap.get(steps[steps.length - 1]?.nodeId || '') || nodeMap.get(seeds[0]);
      let stopMessage = stoppedReason;
      if (!stopMessage && stalledJoins.length > 0 && queue.length === 0 && parallelGroup.length === 0) {
        const names = stalledJoins
          .map((id) => `"${nodeMap.get(id)?.title || id}"`)
          .join(', ');
        stopMessage = `The run stopped before ${names}. This join waits for all its incoming edges, and at least one branch never arrived. Send one edge from each parallel branch into the join, and check success or failure after the join.`;
      }
      stopMessage =
        stopMessage ||
        `Stopped after ${MAX_STEPS} steps. Check for a loop without a loop node or an exit condition.`;
      const stoppedStep: SimulationStepRecord = {
        stepIndex: steps.length,
        nodeId: last?.id || '',
        nodeTitle: last?.title || 'Simulation',
        nodeType: last?.type || 'process',
        summary: 'Simulation stopped',
        detail: stopMessage,
        mutations: [],
        entitySnapshot: JSON.parse(JSON.stringify(state)),
        variablesSnapshot: { ...globalVars },
        activeSwimlaneId: last?.swimlaneId,
        status: 'failed',
        issues: [makeExecutionIssue('execution_error', stopMessage)],
        durationMs: 0,
      };
      steps.push(stoppedStep);
      yield stoppedStep;
    }
  }
}

