import { z } from 'zod';

// =====================
// Scene validation schema
// =====================

const FlowNodeTypeSchema = z.union([
  z.literal('start_end'),
  z.literal('process'),
  z.literal('decision'),
  z.literal('input_output'),
  z.literal('data_store'),
  z.literal('fork_join'),
  z.literal('loop'),
  z.literal('actor'),
  z.literal('http_request'),
  z.literal('entity'),
]);

const FlowchartTypeSchema = z.union([
  z.literal('process'),
  z.literal('swimlane'),
  z.literal('dfd'),
  z.literal('system'),
]);

const FlowPortSchema = z.union([
  z.literal('in'), z.literal('out'), z.literal('out_a'), z.literal('out_b'),
  z.literal('out_true'), z.literal('out_false'), z.literal('loop_continue'), z.literal('loop_exit'),
]);

const HttpMethodSchema = z.union([
  z.literal('GET'), z.literal('POST'), z.literal('PUT'), z.literal('PATCH'), z.literal('DELETE'),
]);

const HttpAuthModeSchema = z.union([
  z.literal('none'), z.literal('bearer'), z.literal('basic'), z.literal('api_key'),
]);

const HttpBodyModeSchema = z.union([
  z.literal('none'), z.literal('json'), z.literal('text'), z.literal('form'),
]);

const HttpResponseFormatSchema = z.union([
  z.literal('auto'), z.literal('json'), z.literal('text'),
]);

export const FlowNodeSchema = z.object({
  id: z.string(),
  type: FlowNodeTypeSchema,
  title: z.string(),
  description: z.string().optional(),
  position: z.object({ x: z.number(), y: z.number() }),
  swimlaneId: z.string().optional(),
  unit: z.string().optional(),
  assignments: z.array(z.object({ target: z.string(), expression: z.string() })).optional(),
  subType: z.enum(['start', 'end']).optional(),
  ruleType: z.enum(['binary_branch', 'percentage_split', 'threshold', 'multi_way']).optional(),
  conditionExpression: z.string().optional(),
  conditions: z.array(z.object({ id: z.string(), left: z.string(), operator: z.string(), right: z.string(), combinator: z.enum(['AND', 'OR']), openParens: z.number(), closeParens: z.number() })).optional(),
  splitPercentageA: z.number().optional(),
  splitPercentageAExpression: z.string().optional(),
  splitPercentageB: z.number().optional(),
  branchALabel: z.string().optional(),
  branchBLabel: z.string().optional(),
  thresholdVariable: z.string().optional(),
  thresholdOperator: z.enum(['>=', '<=', '==', '>', '<']).optional(),
  thresholdValue: z.number().optional(),
  thresholdValueExpression: z.string().optional(),
  ioType: z.enum(['input', 'output']).optional(),
  resourceType: z.enum(['user_entry', 'api_payload', 'document', 'receipt', 'sensor_data']).optional(),
  declaredVariables: z.array(z.object({ id: z.string(), name: z.string(), type: z.enum(['number', 'string', 'boolean', 'object', 'list']), initialValue: z.any(), expression: z.string().optional(), description: z.string().optional() })).optional(),
  storageType: z.enum(['relational_db', 'document_store', 'in_memory', 'escrow', 'campaign', 'bank_account', 'platform_treasury']).optional(),
  state: z.object({}).optional(),
  subTypeForkJoin: z.enum(['fork', 'join']).optional(),
  threadsCount: z.number().optional(),
  loopVariable: z.string().optional(),
  maxIterations: z.number().optional(),
  maxIterationsExpression: z.string().optional(),
  loopCondition: z.string().optional(),
  avatarColor: z.string().optional(),
  role: z.string().optional(),
  valueAmount: z.number().optional(),
  currency: z.string().optional(),
  valueExpression: z.string().optional(),
  customParameters: z.record(z.any()).optional(),
});

export const FlowEdgeSchema = z.object({
  id: z.string(),
  sourceNodeId: z.string(),
  sourcePort: FlowPortSchema,
  targetNodeId: z.string(),
  targetPort: FlowPortSchema,
  label: z.string().optional(),
  condition: z.string().optional(),
  isDefault: z.boolean().optional(),
  isLoopBack: z.boolean().optional(),
  isParallelBranch: z.boolean().optional(),
  waypoints: z.array(z.object({ x: z.number(), y: z.number() })).optional(),
  routing: z.enum(['curved', 'orthogonal']).optional(),
  valuePayload: z.object({ amount: z.number().optional(), tokenType: z.string().optional(), label: z.string().optional() }).optional(),
});

// Export as namespace to avoid redeclaration conflicts
export const SceneSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  description: z.string(),
  category: z.string(),
  flowchartType: FlowchartTypeSchema,
  ownerId: z.string().optional(),
  ownerName: z.string().optional(),
  isPublicTemplate: z.boolean().optional(),
  isPublicShare: z.boolean().optional(),
  shareSlug: z.string().optional(),
  updatedAt: z.string().optional(),
  swimlanes: z.array(z.object({ id: z.string(), name: z.string(), role: z.string(), color: z.string(), y: z.number(), height: z.number() })).optional(),
  stateBoundaries: z.object({ preConditions: z.array(z.string()), postConditions: z.array(z.string()) }).optional(),
  invariants: z.array(z.object({ id: z.string(), description: z.string(), evaluate: z.string() })).optional(),
  variables: z.array(z.object({ id: z.string(), name: z.string(), type: z.enum(['number', 'string', 'boolean', 'object', 'list']), initialValue: z.any(), expression: z.string().optional(), description: z.string().optional() })).optional(),
  nodes: z.array(FlowNodeSchema),
  edges: z.array(FlowEdgeSchema),
});

// Export individual types externally
export type { FlowNodeSchema as FlowNodeType, FlowEdgeSchema as FlowEdgeType, SceneSchema as SceneType };
