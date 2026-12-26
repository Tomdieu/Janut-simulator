import { DecisionRuleClause, FlowNodeType, FlowPort, Scene } from '../types/flow';
import { getDecisionParenBalance } from '../engine/expression';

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
  'entity',
]);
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
            if (!isObject(v) || typeof v.name !== 'string' || !v.name.trim()) {
              errors.push(`nodes[${index}].declaredVariables[${vIdx}] needs a non-empty "name".`);
            }
          });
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
      if (typeof node.maxIterations !== 'number') errors.push(`nodes[${index}] of type "loop" needs numeric "maxIterations".`);
      if (typeof node.loopCondition !== 'string') errors.push(`nodes[${index}] of type "loop" needs "loopCondition".`);
    }
    if (type === 'actor') {
      if (typeof node.role !== 'string') errors.push(`nodes[${index}] of type "actor" needs "role".`);
      if (typeof node.avatarColor !== 'string') errors.push(`nodes[${index}] of type "actor" needs "avatarColor".`);
    }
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
  });

  if (scene.variables !== undefined) {
    if (!Array.isArray(scene.variables)) {
      errors.push('"variables" must be an array.');
    } else {
      scene.variables.forEach((v, idx) => {
        if (!isObject(v) || typeof v.name !== 'string' || !v.name.trim()) {
          errors.push(`variables[${idx}] needs a non-empty "name".`);
        }
      });
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors: errors.slice(0, 20) };
  }

  return { ok: true, errors: [], scene: scene as unknown as Scene };
}
