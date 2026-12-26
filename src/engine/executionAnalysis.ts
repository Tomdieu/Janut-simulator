/**
 * Pure helpers that turn compiled simulation steps into inspection data.
 * Kept independent of React so the inspector, state panel, canvas and summary
 * all read from the same source of truth.
 */

import {
  Scene,
  FlowNodeType,
  SimulationStepRecord,
  ParallelVisit,
  ExecutionIssue,
  ExecutionIssueCategory,
  NodeExecutionStatus,
  ConditionEvaluation,
  StateMutation,
  ValidationIssue,
  TokenPacketData,
  VariableValue,
} from '../types/flow';
import { SimulationCompiler } from './simulationEngine';

export type StepBranch = NonNullable<SimulationStepRecord['branchTaken']>;

export interface ExecutionVisit {
  stepIndex: number;
  nodeId: string;
  nodeTitle: string;
  nodeType: FlowNodeType;
  branchTaken?: StepBranch;
  iterationNumber?: number;
  token?: TokenPacketData;
  summary: string;
  detail: string;
  mutations: StateMutation[];
  status: NodeExecutionStatus;
  issues: ExecutionIssue[];
  inputValues?: Record<string, any>;
  outputValues?: Record<string, any>;
  conditionEvaluation?: ConditionEvaluation;
  durationMs?: number;
  variables?: Record<string, VariableValue>;
  isParallelBranch: boolean;
}

export const issueCategoryLabel = (category: ExecutionIssueCategory): string => {
  switch (category) {
    case 'execution_error':
      return 'Execution error';
    case 'invalid_configuration':
      return 'Invalid configuration';
    case 'failed_condition':
      return 'Failed condition';
    default:
      return 'Issue';
  }
};

export const statusLabel = (status: NodeExecutionStatus): string => {
  switch (status) {
    case 'failed':
      return 'Failed';
    case 'warning':
      return 'Warning';
    default:
      return 'Success';
  }
};

export const getStepStatus = (step: {
  status?: NodeExecutionStatus;
  issues?: ExecutionIssue[];
}): NodeExecutionStatus => {
  if (step.status) return step.status;
  const issues = step.issues || [];
  if (issues.some((issue) => issue.severity === 'error')) return 'failed';
  if (issues.length > 0) return 'warning';
  return 'success';
};

export const getStepIssues = (step: { issues?: ExecutionIssue[] }): ExecutionIssue[] =>
  step.issues || [];

export const getStepVisits = (step: SimulationStepRecord, stepIndex: number): ExecutionVisit[] => {
  const parallel: ParallelVisit[] =
    step.parallelSteps && step.parallelSteps.length > 0 ? step.parallelSteps : [];
  if (parallel.length > 0) {
    return parallel.map((visit) => ({
      stepIndex,
      nodeId: visit.nodeId,
      nodeTitle: visit.nodeTitle,
      nodeType: visit.nodeType,
      branchTaken: visit.branchTaken,
      iterationNumber: visit.iterationNumber,
      token: visit.token,
      summary: visit.summary,
      detail: visit.detail,
      mutations: visit.mutations || [],
      status: getStepStatus(visit),
      issues: getStepIssues(visit),
      inputValues: visit.inputValues,
      outputValues: visit.outputValues,
      conditionEvaluation: visit.conditionEvaluation,
      durationMs: visit.durationMs,
      variables: step.variablesSnapshot,
      isParallelBranch: true,
    }));
  }
  return [
    {
      stepIndex,
      nodeId: step.nodeId,
      nodeTitle: step.nodeTitle,
      nodeType: step.nodeType,
      branchTaken: step.branchTaken,
      iterationNumber: step.iterationNumber,
      token: step.token,
      summary: step.summary,
      detail: step.detail,
      mutations: step.mutations || [],
      status: getStepStatus(step),
      issues: getStepIssues(step),
      inputValues: step.inputValues,
      outputValues: step.outputValues,
      conditionEvaluation: step.conditionEvaluation,
      durationMs: step.durationMs,
      variables: step.variablesSnapshot,
      isParallelBranch: false,
    },
  ];
};

export const getAllVisits = (
  stepRecords: SimulationStepRecord[],
  upToIndex?: number
): ExecutionVisit[] => {
  const last = upToIndex === undefined ? stepRecords.length - 1 : Math.min(upToIndex, stepRecords.length - 1);
  const visits: ExecutionVisit[] = [];
  for (let i = 0; i <= last; i++) {
    visits.push(...getStepVisits(stepRecords[i], i));
  }
  return visits;
};

export const getNodeExecutions = (
  stepRecords: SimulationStepRecord[],
  nodeId: string,
  upToIndex?: number
): ExecutionVisit[] =>
  getAllVisits(stepRecords, upToIndex).filter((visit) => visit.nodeId === nodeId);

export const getStepStateBefore = (
  stepRecords: SimulationStepRecord[],
  stepIndex: number
): Record<string, Record<string, any>> => {
  if (stepRecords.length === 0) return {};
  const idx = Math.max(0, Math.min(stepRecords.length - 1, stepIndex));
  const step = stepRecords[idx];
  if (idx > 0) {
    return JSON.parse(JSON.stringify(stepRecords[idx - 1].entitySnapshot || {}));
  }
  // First step: reconstruct the pre-execution snapshot from this step's mutations.
  const state: Record<string, Record<string, any>> = JSON.parse(
    JSON.stringify(step.entitySnapshot || {})
  );
  [...(step.mutations || [])].reverse().forEach((mutation) => {
    const group = state[mutation.entityId];
    if (!group) return;
    if (mutation.previousValue === undefined) delete group[mutation.property];
    else group[mutation.property] = mutation.previousValue;
  });
  return state;
};

export const getStepVariablesBefore = (
  stepRecords: SimulationStepRecord[],
  stepIndex: number
): Record<string, VariableValue> => {
  if (stepIndex <= 0) return {};
  const prev = stepRecords[stepIndex - 1]?.variablesSnapshot;
  return prev ? { ...prev } : {};
};

export const formatDisplayValue = (value: unknown): string => {
  if (value === undefined) return '—';
  if (value === null) return 'null';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return String(value);
    return Number.isInteger(value) ? String(value) : String(Math.round(value * 10000) / 10000);
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};

export const formatDurationMs = (ms?: number): string => {
  if (ms === undefined || !Number.isFinite(ms)) return '—';
  if (ms < 0.01) return '<0.01 ms';
  if (ms < 1) return `${ms.toFixed(2)} ms`;
  if (ms < 1000) return `${ms.toFixed(1)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
};

export const sameValue = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
};

export const findModifierInStep = (
  step: SimulationStepRecord,
  entityId: string,
  property: string
): { nodeId: string; nodeTitle: string } | null => {
  const visits =
    step.parallelSteps && step.parallelSteps.length > 0 ? step.parallelSteps : [step];
  for (const visit of visits) {
    const match = (visit.mutations || []).find(
      (mutation) => mutation.entityId === entityId && mutation.property === property
    );
    if (match) {
      return {
        nodeId: visit.nodeId || step.nodeId,
        nodeTitle: visit.nodeTitle || step.nodeTitle,
      };
    }
  }
  return null;
};

export const findLastStateModifier = (
  stepRecords: SimulationStepRecord[],
  upToIndex: number,
  entityId: string,
  property: string
): { stepIndex: number; nodeId: string; nodeTitle: string } | null => {
  for (let i = Math.min(upToIndex, stepRecords.length - 1); i >= 0; i--) {
    const modifier = findModifierInStep(stepRecords[i], entityId, property);
    if (modifier) return { stepIndex: i, ...modifier };
  }
  return null;
};

export const findLastVariableModifier = (
  stepRecords: SimulationStepRecord[],
  upToIndex: number,
  variableName: string,
  value: VariableValue
): { stepIndex: number; nodeId: string; nodeTitle: string } | null => {
  for (let i = Math.min(upToIndex, stepRecords.length - 1); i >= 0; i--) {
    const step = stepRecords[i];
    const vars = step.variablesSnapshot || {};
    if (!(variableName in vars) || vars[variableName] !== value) continue;
    const before = getStepVariablesBefore(stepRecords, i);
    if (!(variableName in before) || before[variableName] !== value) {
      return { stepIndex: i, nodeId: step.nodeId, nodeTitle: step.nodeTitle };
    }
  }
  return null;
};

export interface StateVariableRow {
  kind: 'state' | 'variable';
  groupId: string;
  groupTitle: string;
  field: string;
  currentValue: unknown;
  previousValue: unknown;
  changedNow: boolean;
  modifiedBy?: { stepIndex: number; nodeId: string; nodeTitle: string };
}

export const buildStateVariableRows = (
  scene: Scene,
  stepRecords: SimulationStepRecord[],
  currentStepIndex: number,
  liveEntitiesState: Record<string, Record<string, any>>
): StateVariableRow[] => {
  const hasSteps = stepRecords.length > 0;
  const idx = hasSteps ? Math.max(0, Math.min(stepRecords.length - 1, currentStepIndex)) : 0;
  const currentState = hasSteps
    ? stepRecords[idx].entitySnapshot || {}
    : liveEntitiesState || {};
  const previousState = hasSteps ? getStepStateBefore(stepRecords, idx) : currentState;
  const nodeMap = new Map(scene.nodes.map((node) => [node.id, node]));
  const rows: StateVariableRow[] = [];

  const stateIds = new Set<string>([
    ...scene.nodes
      .filter((node) => node.type === 'data_store' || node.type === 'entity')
      .map((node) => node.id),
    ...Object.keys(currentState),
    ...Object.keys(previousState),
  ]);

  stateIds.forEach((entityId) => {
    const current = currentState[entityId] || {};
    const previous = previousState[entityId] || {};
    const fields = new Set<string>([...Object.keys(current), ...Object.keys(previous)]);
    fields.forEach((field) => {
      const currentValue = current[field];
      const previousValue = previous[field];
      const changedNow = !sameValue(currentValue, previousValue);
      let modifiedBy = hasSteps
        ? findLastStateModifier(stepRecords, idx, entityId, field) || undefined
        : undefined;
      if (hasSteps && changedNow && !modifiedBy) {
        modifiedBy = { stepIndex: idx, nodeId: stepRecords[idx].nodeId, nodeTitle: stepRecords[idx].nodeTitle };
      }
      rows.push({
        kind: 'state',
        groupId: entityId,
        groupTitle: nodeMap.get(entityId)?.title || entityId,
        field,
        currentValue,
        previousValue,
        changedNow,
        modifiedBy,
      });
    });
  });

  if (hasSteps) {
    const currentVars = stepRecords[idx].variablesSnapshot || {};
    const previousVars = getStepVariablesBefore(stepRecords, idx);
    const varNames = new Set<string>([...Object.keys(currentVars), ...Object.keys(previousVars)]);
    varNames.forEach((name) => {
      const currentValue = currentVars[name];
      const previousValue = previousVars[name];
      const changedNow = !sameValue(currentValue, previousValue);
      const modifiedBy =
        changedNow && currentValue !== undefined
          ? { stepIndex: idx, nodeId: stepRecords[idx].nodeId, nodeTitle: stepRecords[idx].nodeTitle }
          : currentValue !== undefined
          ? findLastVariableModifier(stepRecords, idx, name, currentValue) || undefined
          : undefined;
      rows.push({
        kind: 'variable',
        groupId: 'runtime-variables',
        groupTitle: 'Runtime variables',
        field: name,
        currentValue,
        previousValue,
        changedNow,
        modifiedBy,
      });
    });
  }

  return rows;
};

export interface SummaryPathEntry {
  stepIndex: number;
  nodeId: string;
  nodeTitle: string;
  nodeType: FlowNodeType;
  status: NodeExecutionStatus;
  branchTaken?: StepBranch;
  iterationNumber?: number;
  summary: string;
  isParallelBranch: boolean;
}

export interface SummaryIssueEntry {
  stepIndex: number;
  nodeId: string;
  nodeTitle: string;
  issue: ExecutionIssue;
}

export interface ExecutionSummary {
  finalStatus: 'completed' | 'completed_with_warnings' | 'failed';
  totalSteps: number;
  totalNodeExecutions: number;
  totalDurationMs: number;
  hasDuration: boolean;
  successfulNodes: number;
  warningNodes: number;
  failedNodes: number;
  finalState: Record<string, Record<string, any>>;
  finalVariables: Record<string, VariableValue>;
  path: SummaryPathEntry[];
  errors: SummaryIssueEntry[];
  warnings: SummaryIssueEntry[];
  validationIssues: ValidationIssue[];
  failedNodeIds: string[];
}

export const buildExecutionSummary = (
  scene: Scene,
  stepRecords: SimulationStepRecord[],
  validationIssues?: ValidationIssue[]
): ExecutionSummary => {
  const modelIssues = validationIssues ?? SimulationCompiler.validateScene(scene);
  const path: SummaryPathEntry[] = [];
  const errors: SummaryIssueEntry[] = [];
  const warnings: SummaryIssueEntry[] = [];
  const failedNodeIds = new Set<string>();
  let successfulNodes = 0;
  let warningNodes = 0;
  let failedNodes = 0;
  let totalDurationMs = 0;
  let hasDuration = false;

  stepRecords.forEach((step, stepIndex) => {
    if (typeof step.durationMs === 'number' && Number.isFinite(step.durationMs)) {
      totalDurationMs += step.durationMs;
      hasDuration = true;
    }
    const visits = getStepVisits(step, stepIndex);
    visits.forEach((visit) => {
      const status = visit.status;
      if (status === 'failed') {
        failedNodes += 1;
        failedNodeIds.add(visit.nodeId);
      } else if (status === 'warning') {
        warningNodes += 1;
      } else {
        successfulNodes += 1;
      }
      path.push({
        stepIndex,
        nodeId: visit.nodeId,
        nodeTitle: visit.nodeTitle,
        nodeType: visit.nodeType,
        status,
        branchTaken: visit.branchTaken,
        iterationNumber: visit.iterationNumber,
        summary: visit.summary,
        isParallelBranch: visit.isParallelBranch,
      });
      visit.issues.forEach((issue) => {
        const entry: SummaryIssueEntry = {
          stepIndex,
          nodeId: visit.nodeId,
          nodeTitle: visit.nodeTitle,
          issue,
        };
        if (issue.severity === 'error') errors.push(entry);
        else warnings.push(entry);
      });
    });
  });

  const lastStep = stepRecords[stepRecords.length - 1];
  const finalStatus: ExecutionSummary['finalStatus'] =
    errors.length > 0 || failedNodes > 0
      ? 'failed'
      : warnings.length > 0 || warningNodes > 0 || modelIssues.length > 0
      ? 'completed_with_warnings'
      : 'completed';

  return {
    finalStatus,
    totalSteps: stepRecords.length,
    totalNodeExecutions: path.length,
    totalDurationMs,
    hasDuration,
    successfulNodes,
    warningNodes,
    failedNodes,
    finalState: lastStep?.entitySnapshot || {},
    finalVariables: lastStep?.variablesSnapshot || {},
    path,
    errors,
    warnings,
    validationIssues: modelIssues,
    failedNodeIds: [...failedNodeIds],
  };
};

export const getFailedNodeIds = (
  stepRecords: SimulationStepRecord[],
  upToIndex?: number
): string[] => {
  const ids = new Set<string>();
  getAllVisits(stepRecords, upToIndex).forEach((visit) => {
    if (visit.status === 'failed') ids.add(visit.nodeId);
  });
  return [...ids];
};
