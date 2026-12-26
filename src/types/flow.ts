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

export interface StateAssignment {
  target: string;     // e.g. "store-campaign-fund.balance"
  expression: string; // e.g. "balance + token.amount"
}

export interface BaseNode {
  id: string;
  type: FlowNodeType;
  title: string;
  description?: string;
  position: Position;
  swimlaneId?: string; // Lane assignment for cross-functional swimlanes
  unit?: string;       // e.g. "$", "credits", "units", "pts", "records"
  assignments?: StateAssignment[]; // State field updates executed when this node runs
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
  currency?: string;
  targetEntityId?: string;
  customParameters?: Record<string, any>;
}

// 3. Decision Node (Conditional Branching)
export interface DecisionNode extends BaseNode {
  type: 'decision' | 'condition';
  ruleType: 'binary_branch' | 'percentage_split' | 'threshold' | 'multi_way';
  // Binary branch
  conditionExpression?: string; // e.g. "Goal Reached?" or "Score >= 80"
  trueBranchLabel?: string;
  falseBranchLabel?: string;
  // Percentage split
  splitPercentageA?: number;
  splitPercentageB?: number;
  branchALabel?: string;
  branchBLabel?: string;
  // Threshold
  thresholdVariable?: string;
  thresholdOperator?: '>=' | '<=' | '==' | '>' | '<';
  thresholdValue?: number;
}

// 4. Input / Output Node (I/O)
export interface InputOutputNode extends BaseNode {
  type: 'input_output';
  ioType: 'input' | 'output';
  resourceType: 'user_entry' | 'api_payload' | 'document' | 'receipt' | 'sensor_data';
  payloadSchema?: string;
  valueAmount?: number;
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

export type FlowNode =
  | StartEndNode
  | ProcessNode
  | DecisionNode
  | InputOutputNode
  | DataStoreNode
  | ForkJoinNode
  | LoopNode
  | ActorNode;

export type FlowPort = 'in' | 'out' | 'out_a' | 'out_b' | 'out_true' | 'out_false' | 'loop_continue' | 'loop_exit';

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
  /** True when the owner published a short public link stored in Supabase. */
  isPublicShare?: boolean;
  /** Short slug used in public share links (`/simulator?share=<slug>`). */
  shareSlug?: string;
  /** ISO timestamp of the last save. */
  updatedAt?: string;
  swimlanes?: Swimlane[];
  stateBoundaries?: StateBoundaries;
  nodes: FlowNode[];
  edges: FlowEdge[];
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
  /** Runtime variables visible after this node ran. */
  variables?: Record<string, number>;
}

export interface ParallelVisit extends ExecutionMetadata {
  nodeId: string;
  nodeTitle: string;
  nodeType: FlowNodeType;
  edgeTraversedId?: string;
  branchTaken?: SimulationStepRecord['branchTaken'];
  iterationNumber?: number;
  token?: TokenPacketData;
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
  /** When a fork branch wave runs several nodes at once, each visit is listed here. */
  parallelSteps?: ParallelVisit[];
  summary: string;
  detail: string;
  mutations: StateMutation[];
  entitySnapshot: Record<string, Record<string, any>>;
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
