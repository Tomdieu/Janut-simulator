/**
 * Metamodel & Type Definitions for Flow Simulator
 * Comprehensive domain model supporting:
 * 1. Structural Architectures (Standard Process, Swimlane, DFD, System Flowcharts)
 * 2. Logic Control Patterns (Sequential, Conditional Branching, Looping & Iteration, Parallel Concurrency)
 * 3. Data & State Handling (Inputs/Outputs, Data Persistence Stores, State Boundaries)
 */

export type FlowchartType = 'process' | 'swimlane' | 'dfd' | 'system';

export type FlowNodeType =
  | 'start_end'      // Terminator / Boundary: Start or End with pre/post-conditions
  | 'process'        // Standard Process / Action task
  | 'decision'       // Conditional Decision diamond (Binary True/False or Multi-way)
  | 'input_output'   // I/O Parallelogram (External inputs, user data, output artifacts)
  | 'data_store'     // Persistent storage (Database, internal memory, file archive)
  | 'fork_join'      // Parallel processing (Concurrency fork or join synchronization)
  | 'loop'           // Looping / Iteration controller with feedback path
  | 'actor'          // Persona / Role initiating flow
  | 'action'         // Backward-compatible alias for process
  | 'condition'      // Backward-compatible alias for decision
  | 'http_request'   // Outbound HTTP API call
  | 'entity';        // Backward-compatible state entity

export interface Position {
  x: number;
  y: number;
}

export interface Swimlane {
  id: string;
  name: string;
  role: string;
  color: string;
  y: number;
  height: number;
}

export type VariableType = 'number' | 'string' | 'boolean' | 'object' | 'list';
/** Primitive values, or parsed JSON objects / arrays for `object` and `list` variables. */
export type VariableValue = number | string | boolean | Record<string, any> | any[];

export interface VariableDeclaration {
  id: string;
  name: string;         // Identifier used in expressions, e.g. "orderAmount"
  type: VariableType;
  initialValue: VariableValue;
  expression?: string;  // Optional formula evaluated at declaration time
  description?: string;
}

export interface StateAssignment {
  target: string;     // Variable name (e.g. "tax" / "vars.tax") or store field (e.g. "store-campaign-fund.balance")
  expression: string; // e.g. "balance + token.amount" or "orderAmount * taxRate"
}

export interface BaseNode {
  id: string;
  type: FlowNodeType;
  title: string;
  description?: string;
  position: Position;
  swimlaneId?: string; // Lane assignment for cross-functional swimlanes
  unit?: string;       // e.g. "$", "credits", "units", "pts", "records"
  assignments?: StateAssignment[]; // Variable or state field updates executed when this node runs
}

// 1. Start / End Terminator Node (State Boundaries)
export interface StartEndNode extends BaseNode {
  type: 'start_end';
  subType: 'start' | 'end';
  stateConstraint?: string; // Pre-condition (for Start) or Post-condition (for End)
}

// 2. Process / Action Node
export interface ProcessNode extends BaseNode {
  type: 'process' | 'action';
  category?: string;
  actorId?: string;
  valueAmount?: number;
  valueExpression?: string; // Optional formula to compute outgoing token amount from variables/state
  currency?: string;
  targetEntityId?: string;
  customParameters?: Record<string, any>;
}

export type ConditionOperator = '>=' | '<=' | '==' | '!=' | '>' | '<';

export interface DecisionRuleClause {
  id: string;
  left: string;               // variable name, store.field, or expression
  operator: ConditionOperator;
  right: string;              // number, string literal, variable, or expression
  combinator?: 'AND' | 'OR';  // joins this clause with the previous clause (index > 0)
  openParens?: number;        // number of "(" placed before this clause
  closeParens?: number;       // number of ")" placed after this clause
}

// 3. Decision Node (Conditional Branching)
export interface DecisionNode extends BaseNode {
  type: 'decision' | 'condition';
  ruleType: 'binary_branch' | 'percentage_split' | 'threshold' | 'multi_way';
  // Binary branch / combined multi-condition rules
  conditionExpression?: string; // e.g. "creditScore >= 680 && debtRatio <= 0.4"
  conditions?: DecisionRuleClause[]; // Optional visual multi-condition builder clauses (AND / OR)
  trueBranchLabel?: string;
  falseBranchLabel?: string;
  // Percentage split
  splitPercentageA?: number;
  splitPercentageAExpression?: string; // Optional formula/variable for branch A %
  splitPercentageB?: number;
  branchALabel?: string;
  branchBLabel?: string;
  // Threshold
  thresholdVariable?: string;
  thresholdOperator?: '>=' | '<=' | '==' | '>' | '<';
  thresholdValue?: number;
  thresholdValueExpression?: string; // Optional variable/formula to compare against
}

// 4. Input / Output Node (I/O)
export interface InputOutputNode extends BaseNode {
  type: 'input_output';
  ioType: 'input' | 'output';
  resourceType: 'user_entry' | 'api_payload' | 'document' | 'receipt' | 'sensor_data';
  payloadSchema?: string;
  outputTemplate?: string; // Optional text template with {{varName}} or {{expr}} placeholders
  valueExpression?: string; // Optional formula to compute outgoing token amount from variables/state
  declaredVariables?: VariableDeclaration[]; // Variables declared/initialized when this input runs
}

// 5. Data Store Node (Persistence)
export interface DataStoreNode extends BaseNode {
  type: 'data_store' | 'entity';
  storageType: 'relational_db' | 'document_store' | 'in_memory' | 'escrow' | 'campaign' | 'bank_account' | 'platform_treasury';
  state: {
    balance?: number;
    goal?: number;
    capacity?: number;
    status?: string;
    items?: number;
    currency?: string;
    unit?: string;
    recordsCount?: number;
    metadata?: Record<string, any>;
    /** Example scenes may store their own fields, e.g. stock or requestCount. */
    [field: string]: any;
  };
}

// 6. Fork / Join Node (Parallel Concurrency)
export interface ForkJoinNode extends BaseNode {
  type: 'fork_join';
  subType: 'fork' | 'join';
  threadsCount: number;
}

// 7. Looping & Iteration Node
export interface LoopNode extends BaseNode {
  type: 'loop';
  loopVariable: string;       // e.g. "donor_count" or "attempts"
  currentIteration?: number;
  maxIterations: number;      // e.g. 3 iterations
  maxIterationsExpression?: string; // Optional variable/formula for max iterations
  loopCondition: string;      // e.g. "Iteration < 3"
  continueBranchLabel?: string;
  exitBranchLabel?: string;
}

// 8. Actor Node
export interface ActorNode extends BaseNode {
  type: 'actor';
  role: string;
  avatarColor: string;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type HttpAuthMode = 'none' | 'bearer' | 'basic' | 'api_key';
export type HttpBodyMode = 'none' | 'json' | 'text' | 'form';
export type HttpResponseFormat = 'auto' | 'json' | 'text';

/** A header or query parameter. Values may contain {{expr}} templates. */
export interface HttpKeyValue {
  id?: string;
  key: string;
  value: string;
  enabled?: boolean;
}

/**
 * Auth settings. The secret itself is never part of the scene: `credentialRef`
 * names a credential kept in the browser's session store.
 */
export interface HttpAuthConfig {
  mode: HttpAuthMode;
  credentialRef?: string;
  /** Header name used by the api_key mode. Defaults to X-Api-Key. */
  headerName?: string;
  /** Plain user name for basic auth. The password comes from credentialRef. */
  username?: string;
}

/** Offline response, used for demos and tests. Sends no network request. */
export interface HttpMockConfig {
  enabled: boolean;
  status: number;
  body: string;
  delayMs?: number;
}

export interface HttpRequestConfig {
  method: HttpMethod;
  url: string; // may contain {{expr}} placeholders
  headers: HttpKeyValue[];
  queryParams: HttpKeyValue[];
  bodyMode: HttpBodyMode;
  body: string; // may contain {{expr}} placeholders
  auth: HttpAuthConfig;
  timeoutMs: number;
  responseFormat: HttpResponseFormat;
  /** Variable that receives the response object. Defaults to "response". */
  responseVariable: string;
  mock: HttpMockConfig;
  /** When true, any status >= 400 fails the step. */
  failOnHttpError?: boolean;
}

// 9. HTTP Request Node (outbound API call)
export interface HttpRequestNode extends BaseNode {
  type: 'http_request';
  request: HttpRequestConfig;
}

export type FlowNode =
  | StartEndNode
  | ProcessNode
  | DecisionNode
  | InputOutputNode
  | DataStoreNode
  | ForkJoinNode
  | LoopNode
  | ActorNode
  | HttpRequestNode;

export type FlowPort = 'in' | 'out' | 'out_a' | 'out_b' | 'out_true' | 'out_false' | 'loop_continue' | 'loop_exit';

export interface FlowPoint {
  x: number;
  y: number;
}

export type EdgeRoutingStyle = 'curved' | 'orthogonal';

export interface FlowEdge {
  id: string;
  sourceNodeId: string;
  sourcePort: FlowPort;
  targetNodeId: string;
  targetPort: FlowPort;
  label?: string;
  condition?: string;    // Optional condition. Used by multi-way decisions and guarded edges
  isDefault?: boolean;   // Fallback edge for multi-way decisions
  isLoopBack?: boolean; // indicates an iterative backwards route
  isParallelBranch?: boolean;
  /** User-adjusted bend points in canvas coordinates. */
  waypoints?: FlowPoint[];
  /** Connector style. Defaults to curved. */
  routing?: EdgeRoutingStyle;
  valuePayload?: {
    amount?: number;
    tokenType?: string;
    label?: string;
  };
}

export interface StateBoundaries {
  preConditions: string[];
  postConditions: string[];
}

export interface Scene {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  flowchartType: FlowchartType;
  ownerId?: string;
  ownerName?: string;
  isPublicTemplate?: boolean;
  /** True when the owner published a short public link stored in the database. */
  isPublicShare?: boolean;
  /** Short slug used in public share links (`/simulator?share=<slug>`). */
  shareSlug?: string;
  /** Id of the source scene this scene was forked from. */
  forkedFromId?: string;
  /** ISO timestamp of the last save. */
  updatedAt?: string;
  swimlanes?: Swimlane[];
  stateBoundaries?: StateBoundaries;
  nodes: FlowNode[];
  edges: FlowEdge[];
  variables?: VariableDeclaration[];
  invariants?: Array<{
    id: string;
    description: string;
    evaluate: string;
  }>;
}

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning';
  message: string;
  nodeId?: string;
  edgeId?: string;
}

export interface StateMutation {
  entityId: string;
  entityTitle: string;
  property: string;
  previousValue: any;
  newValue: any;
  deltaText: string;
}

export interface TokenPacketData {
  edgeId: string;
  fromNodeId: string;
  toNodeId: string;
  amount?: number;
  label?: string;
  tokenType?: string;
  color?: string;
  isParallel?: boolean;
}

/** Structured problem found while compiling or executing a node. */
export type ExecutionIssueCategory =
  | 'execution_error'       // runtime failure while evaluating/updating something
  | 'invalid_configuration' // the node/model is configured incorrectly
  | 'failed_condition';     // a condition expression could not be evaluated

export interface ExecutionIssue {
  severity: 'error' | 'warning';
  category: ExecutionIssueCategory;
  message: string;
}

export type NodeExecutionStatus = 'success' | 'warning' | 'failed';

/** Details of a conditional branch evaluation performed by the engine. */
export interface ConditionEvaluation {
  ruleType?: string;
  expression: string;
  /** Boolean outcome when the rule evaluates to true/false. Undefined for splits. */
  result?: boolean;
  /** Human-readable description of the chosen branch/outcome. */
  outcomeText: string;
  branchTaken?: SimulationStepRecord['branchTaken'];
  branchLabel?: string;
  error?: string;
}

export interface ExecutionMetadata {
  status?: NodeExecutionStatus;
  /** Values received by the node (incoming token, iteration, variables). */
  inputValues?: Record<string, any>;
  /** Values produced by the node (outgoing amount, next nodes, iteration). */
  outputValues?: Record<string, any>;
  issues?: ExecutionIssue[];
  conditionEvaluation?: ConditionEvaluation;
  durationMs?: number;
}

export interface ParallelVisit extends ExecutionMetadata {
  nodeId: string;
  nodeTitle: string;
  nodeType: FlowNodeType;
  edgeTraversedId?: string;
  branchTaken?: SimulationStepRecord['branchTaken'];
  iterationNumber?: number;
  token?: TokenPacketData;
  /** All branch tokens consumed by a join node (so every outgoing signal is animated). */
  arrivalTokens?: TokenPacketData[];
  summary: string;
  detail: string;
  mutations: StateMutation[];
  activeSwimlaneId?: string;
}

export interface SimulationStepRecord extends ExecutionMetadata {
  stepIndex: number;
  nodeId: string;
  nodeTitle: string;
  nodeType: FlowNodeType;
  edgeTraversedId?: string;
  branchTaken?: 'A' | 'B' | 'true' | 'false' | 'loop_body' | 'loop_exit' | 'parallel' | 'default';
  iterationNumber?: number;
  token?: TokenPacketData;
  /** All branch tokens consumed by a join node (so every incoming signal is animated). */
  arrivalTokens?: TokenPacketData[];
  /** When a fork branch wave runs several nodes at once, each visit is listed here. */
  parallelSteps?: ParallelVisit[];
  summary: string;
  detail: string;
  mutations: StateMutation[];
  entitySnapshot: Record<string, Record<string, any>>;
  variablesSnapshot?: Record<string, VariableValue>;
  activeSwimlaneId?: string;
}

export type SimulationStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface SimulationEngineState {
  status: SimulationStatus;
  currentStepIndex: number;
  activeNodeId: string | null;
  activeEdgeId: string | null;
  activeToken: TokenPacketData | null;
  stepRecords: SimulationStepRecord[];
  currentEntitiesState: Record<string, Record<string, any>>;
  speedMultiplier: number;
}
