import { DecisionRuleClause, FlowNodeType, FlowPort, Scene } from '../types/flow';
import { getDecisionParenBalance } from '../engine/expression.js';

const FLOWCHART_TYPES = new Set(['process', 'swimlane', 'dfd', 'system']);
const NODE_TYPES = new Set<FlowNodeType>([
  'start_end',
  'process',
  'decision',
  'input_output',
  'data_store',
  'fork_join',
  'loop',
  'actor',
  'action',
  'condition',
  'http_request',
  'entity',
]);
const HTTP_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
const HTTP_BODY_MODES = new Set(['none', 'json', 'text', 'form']);
const HTTP_RESPONSE_FORMATS = new Set(['auto', 'json', 'text']);
const HTTP_AUTH_MODES = new Set(['none', 'bearer', 'basic', 'api_key']);
const VARIABLE_TYPES = new Set(['number', 'string', 'boolean', 'object', 'list']);
const PORTS = new Set<FlowPort>([
  'in',
  'out',
  'out_a',
  'out_b',
  'out_true',
  'out_false',
  'loop_continue',
  'loop_exit',
]);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateVariable(raw: unknown, where: string, errors: string[]) {
  if (!isObject(raw)) {
    errors.push(`${where} must be an object.`);
    return;
  }
  if (typeof raw.name !== 'string' || !raw.name.trim()) {
    errors.push(`${where} needs a non-empty "name".`);
  }
  if (raw.type !== undefined && !VARIABLE_TYPES.has(String(raw.type))) {
    errors.push(`${where}.type must be number, string, boolean, object or list.`);
  }
  if (raw.type === 'list') {
    if (!Array.isArray(raw.initialValue)) {
      errors.push(`${where}.initialValue must be an array for a list variable.`);
    } else if (
      raw.initialValue.some(
        (value) =>
          (typeof value !== 'number' && typeof value !== 'string' && typeof value !== 'boolean') ||
          (typeof value === 'number' && !Number.isFinite(value))
      )
    ) {
      errors.push(`${where}.initialValue list items must be primitive values.`);
    }
  }
}

/** True when the text uses "? :" outside a string literal. The app has no conditional operator. */
export function containsTernary(text: string): boolean {
  let quote: string | null = null;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quote) {
      if (char === '\\') i += 1;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '?') return true;
  }
  return false;
}

const TERNARY_HINT =
  'uses "? :". This app has no conditional operator. Use a boolean as 1 or 0 instead, for example "count + (status == \"ok\")".';

export function validateScene(input: unknown): { ok: boolean; errors: string[]; scene?: Scene } {
  const errors: string[] = [];
  if (!isObject(input)) {
    return { ok: false, errors: ['The JSON must be an object.'] };
  }

  const scene = input as Record<string, unknown>;

  const requireString = (field: string) => {
    if (typeof scene[field] !== 'string' || !scene[field]) {
      errors.push(`"${field}" must be a non-empty string.`);
    }
  };

  requireString('id');
  requireString('title');
  requireString('subtitle');
  requireString('description');
  requireString('category');

  if (!FLOWCHART_TYPES.has(String(scene.flowchartType))) {
    errors.push('"flowchartType" must be "process", "swimlane", "dfd", or "system".');
  }

  if (!Array.isArray(scene.nodes)) {
    errors.push('"nodes" must be an array.');
  }
  if (!Array.isArray(scene.edges)) {
    errors.push('"edges" must be an array.');
  }

  const nodeIds = new Set<string>();
  const nodes = Array.isArray(scene.nodes) ? scene.nodes : [];

  nodes.forEach((rawNode, index) => {
    if (!isObject(rawNode)) {
      errors.push(`nodes[${index}] must be an object.`);
      return;
    }
    const node = rawNode as Record<string, unknown>;
    if (typeof node.id !== 'string' || !node.id) {
      errors.push(`nodes[${index}].id must be a non-empty string.`);
      return;
    }
    if (nodeIds.has(node.id)) {
      errors.push(`Duplicate node id "${node.id}".`);
    }
    nodeIds.add(node.id);

    if (!NODE_TYPES.has(node.type as FlowNodeType)) {
      errors.push(`nodes[${index}].type is not a valid node type.`);
    }
    if (typeof node.title !== 'string' || !node.title) {
      errors.push(`nodes[${index}].title must be a non-empty string.`);
    }
    if (!isObject(node.position) || typeof node.position.x !== 'number' || typeof node.position.y !== 'number') {
      errors.push(`nodes[${index}].position must have numeric x and y.`);
    }

    const type = node.type as FlowNodeType;
    if (type === 'start_end' && (node.subType !== 'start' && node.subType !== 'end')) {
      errors.push(`nodes[${index}] of type "start_end" needs subType "start" or "end".`);
    }
    if ((type === 'decision' || type === 'condition') && typeof node.ruleType !== 'string') {
      errors.push(`nodes[${index}] of type "${type}" needs "ruleType".`);
    }
    if ((type === 'decision' || type === 'condition') && node.conditions !== undefined) {
      if (!Array.isArray(node.conditions)) {
        errors.push(`nodes[${index}].conditions must be an array.`);
      } else {
        const balance = getDecisionParenBalance(node.conditions as DecisionRuleClause[]);
        if (balance !== 0) {
          errors.push(`nodes[${index}].conditions has unbalanced parentheses.`);
        }
      }
    }
    if (type === 'input_output') {
      if (node.ioType !== 'input' && node.ioType !== 'output') {
        errors.push(`nodes[${index}] of type "input_output" needs ioType "input" or "output".`);
      }
      if (typeof node.resourceType !== 'string') {
        errors.push(`nodes[${index}] of type "input_output" needs "resourceType".`);
      }
      if (node.declaredVariables !== undefined) {
        if (!Array.isArray(node.declaredVariables)) {
          errors.push(`nodes[${index}].declaredVariables must be an array.`);
        } else {
          node.declaredVariables.forEach((v, vIdx) => {
            validateVariable(v, `nodes[${index}].declaredVariables[${vIdx}]`, errors);
          });
        }
      }
    }
    if (type === 'http_request') {
      if (!isObject(node.request)) {
        errors.push(`nodes[${index}] of type "http_request" needs a "request" object.`);
      } else {
        const request = node.request as Record<string, unknown>;
        if (!HTTP_METHODS.has(String(request.method))) {
          errors.push(`nodes[${index}].request.method must be GET, POST, PUT, PATCH or DELETE.`);
        }
        if (typeof request.url !== 'string' || !request.url.trim()) {
          errors.push(`nodes[${index}].request.url must be a non-empty string.`);
        }
        if (
          request.timeoutMs !== undefined &&
          (typeof request.timeoutMs !== 'number' || request.timeoutMs < 1000 || request.timeoutMs > 60000)
        ) {
          errors.push(`nodes[${index}].request.timeoutMs must be between 1000 and 60000.`);
        }
        if (request.bodyMode !== undefined && !HTTP_BODY_MODES.has(String(request.bodyMode))) {
          errors.push(`nodes[${index}].request.bodyMode must be none, json, text or form.`);
        }
        if (
          request.responseFormat !== undefined &&
          !HTTP_RESPONSE_FORMATS.has(String(request.responseFormat))
        ) {
          errors.push(`nodes[${index}].request.responseFormat must be auto, json or text.`);
        }
        if (isObject(request.auth) && !HTTP_AUTH_MODES.has(String(request.auth.mode))) {
          errors.push(`nodes[${index}].request.auth.mode must be none, bearer, basic or api_key.`);
        }
        if (request.headers !== undefined && !Array.isArray(request.headers)) {
          errors.push(`nodes[${index}].request.headers must be an array.`);
        }
        if (request.queryParams !== undefined && !Array.isArray(request.queryParams)) {
          errors.push(`nodes[${index}].request.queryParams must be an array.`);
        }
        if (request.mock !== undefined && !isObject(request.mock)) {
          errors.push(`nodes[${index}].request.mock must be an object.`);
        }
      }
    }

    if (type === 'data_store' || type === 'entity') {
      if (typeof node.storageType !== 'string') {
        errors.push(`nodes[${index}] of type "${type}" needs "storageType".`);
      }
      if (!isObject(node.state)) {
        errors.push(`nodes[${index}] of type "${type}" needs a "state" object.`);
      }
    }
    if (type === 'fork_join') {
      if (node.subType !== 'fork' && node.subType !== 'join') {
        errors.push(`nodes[${index}] of type "fork_join" needs subType "fork" or "join".`);
      }
      if (typeof node.threadsCount !== 'number') {
        errors.push(`nodes[${index}] of type "fork_join" needs numeric "threadsCount".`);
      }
    }
    if (type === 'loop') {
      if (typeof node.loopVariable !== 'string') errors.push(`nodes[${index}] of type "loop" needs "loopVariable".`);
      if (
        typeof node.maxIterations !== 'number' ||
        !Number.isInteger(node.maxIterations) ||
        node.maxIterations < 1
      ) {
        errors.push(`nodes[${index}] of type "loop" needs positive integer "maxIterations".`);
      }
      if (typeof node.loopCondition !== 'string') errors.push(`nodes[${index}] of type "loop" needs "loopCondition".`);
    }
    if (type === 'actor') {
      if (typeof node.role !== 'string') errors.push(`nodes[${index}] of type "actor" needs "role".`);
      if (typeof node.avatarColor !== 'string') errors.push(`nodes[${index}] of type "actor" needs "avatarColor".`);
    }

    const expressions: Array<[string, unknown]> = [
      ['conditionExpression', node.conditionExpression],
      ['loopCondition', node.loopCondition],
      ['thresholdValueExpression', node.thresholdValueExpression],
      ['splitPercentageAExpression', node.splitPercentageAExpression],
    ];
    if (Array.isArray(node.assignments)) {
      node.assignments.forEach((assignment, aIdx) => {
        if (isObject(assignment)) {
          expressions.push([`assignments[${aIdx}].expression`, assignment.expression]);
        }
      });
    }
    if (Array.isArray(node.declaredVariables)) {
      node.declaredVariables.forEach((variable, vIdx) => {
        if (isObject(variable)) {
          expressions.push([`declaredVariables[${vIdx}].expression`, variable.expression]);
        }
      });
    }
    expressions.forEach(([field, value]) => {
      if (typeof value === 'string' && containsTernary(value)) {
        errors.push(`nodes[${index}].${field} ${TERNARY_HINT}`);
      }
    });
  });

  const edges = Array.isArray(scene.edges) ? scene.edges : [];
  const edgeIds = new Set<string>();
  edges.forEach((rawEdge, index) => {
    if (!isObject(rawEdge)) {
      errors.push(`edges[${index}] must be an object.`);
      return;
    }
    const edge = rawEdge as Record<string, unknown>;
    if (typeof edge.id !== 'string' || !edge.id) errors.push(`edges[${index}].id must be a non-empty string.`);
    else if (edgeIds.has(edge.id)) errors.push(`Duplicate edge id "${edge.id}".`);
    else edgeIds.add(edge.id);

    if (typeof edge.sourceNodeId !== 'string' || !nodeIds.has(edge.sourceNodeId)) {
      errors.push(`edges[${index}].sourceNodeId must point to an existing node.`);
    }
    if (typeof edge.targetNodeId !== 'string' || !nodeIds.has(edge.targetNodeId)) {
      errors.push(`edges[${index}].targetNodeId must point to an existing node.`);
    }
    if (!PORTS.has(edge.sourcePort as FlowPort)) {
      errors.push(`edges[${index}].sourcePort is not a valid port.`);
    }
    if (!PORTS.has(edge.targetPort as FlowPort)) {
      errors.push(`edges[${index}].targetPort is not a valid port.`);
    }
    if (edge.routing !== undefined && edge.routing !== 'curved' && edge.routing !== 'orthogonal') {
      errors.push(`edges[${index}].routing must be "curved" or "orthogonal".`);
    }
    if (edge.waypoints !== undefined) {
      if (!Array.isArray(edge.waypoints)) {
        errors.push(`edges[${index}].waypoints must be an array of points.`);
      } else {
        edge.waypoints.forEach((point, pointIndex) => {
          if (
            !isObject(point) ||
            typeof point.x !== 'number' ||
            !Number.isFinite(point.x) ||
            typeof point.y !== 'number' ||
            !Number.isFinite(point.y)
          ) {
            errors.push(`edges[${index}].waypoints[${pointIndex}] must have numeric x and y.`);
          }
        });
      }
    }
    if (typeof edge.condition === 'string' && containsTernary(edge.condition)) {
      errors.push(`edges[${index}].condition ${TERNARY_HINT}`);
    }
  });

  const checkExpression = (where: string, value: unknown) => {
    if (typeof value === 'string' && containsTernary(value)) {
      errors.push(`${where} ${TERNARY_HINT}`);
    }
  };

  if (Array.isArray(scene.invariants)) {
    scene.invariants.forEach((invariant, idx) => {
      if (isObject(invariant)) checkExpression(`invariants[${idx}].evaluate`, invariant.evaluate);
    });
  }

  if (isObject(scene.stateBoundaries)) {
    const boundaries = scene.stateBoundaries;
    for (const key of ['preConditions', 'postConditions']) {
      const list = boundaries[key];
      if (Array.isArray(list)) {
        list.forEach((item, idx) => checkExpression(`stateBoundaries.${key}[${idx}]`, item));
      }
    }
  }

  if (scene.variables !== undefined) {
    if (!Array.isArray(scene.variables)) {
      errors.push('"variables" must be an array.');
    } else {
      scene.variables.forEach((v, idx) => {
        validateVariable(v, `variables[${idx}]`, errors);
      });
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors: errors.slice(0, 20) };
  }

  return { ok: true, errors: [], scene: scene as unknown as Scene };
}
