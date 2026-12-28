import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  CornerDownRight,
  Timer,
} from 'lucide-react';
import { NodeExecutionStatus, ExecutionIssue } from '../../types/flow';
import {
  ExecutionVisit,
  formatDisplayValue,
  formatDurationMs,
  issueCategoryLabel,
  statusLabel,
} from '../../engine/executionAnalysis';

export const ExecutionStatusBadge: React.FC<{
  status: NodeExecutionStatus;
  showIcon?: boolean;
}> = ({ status, showIcon = true }) => {
  const cls =
    status === 'failed'
      ? 'ds-badge ds-badge-danger'
      : status === 'warning'
      ? 'ds-badge ds-badge-warn'
      : 'ds-badge ds-badge-ok';
  return (
    <span className={cls}>
      {showIcon &&
        (status === 'failed' ? (
          <AlertCircle className="w-3 h-3" />
        ) : status === 'warning' ? (
          <AlertTriangle className="w-3 h-3" />
        ) : (
          <CheckCircle2 className="w-3 h-3" />
        ))}
      {statusLabel(status)}
    </span>
  );
};

const nodeTypeLabel = (type: string): string => {
  switch (type) {
    case 'start_end':
      return 'Start / End';
    case 'decision':
    case 'condition':
      return 'Decision';
    case 'input_output':
      return 'Input / Output';
    case 'http_request':
      return 'HTTP request';
    case 'data_store':
    case 'entity':
      return 'Data store';
    case 'fork_join':
      return 'Fork / Join';
    case 'loop':
      return 'Loop';
    case 'action':
      return 'Process';
    case 'process':
      return 'Process';
    case 'actor':
      return 'Actor';
    default:
      return type;
  }
};

export const branchLabelText = (branch?: string): string => {
  if (!branch) return '';
  if (branch === 'true') return 'TRUE';
  if (branch === 'false') return 'FALSE';
  if (branch === 'loop_body') return 'Continue';
  if (branch === 'loop_exit') return 'Exit';
  if (branch === 'parallel') return 'Parallel';
  if (branch === 'default') return 'Default';
  return `Branch ${branch}`;
};

const issueTone = (issue: ExecutionIssue): string =>
  issue.severity === 'error'
    ? 'border-[#f2c2be] bg-danger-soft text-danger'
    : 'border-[#ecd3a1] bg-warn-soft text-warn';

export const IssueRow: React.FC<{ issue: ExecutionIssue }> = ({ issue }) => (
  <div className={`p-2.5 rounded-md border text-[11.5px] ${issueTone(issue)}`}>
    <div className="flex items-center gap-1.5 font-medium mb-0.5">
      {issue.severity === 'error' ? (
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>{issueCategoryLabel(issue.category)}</span>
    </div>
    <p className="leading-snug opacity-90 break-words">{issue.message}</p>
  </div>
);

const ValueRow: React.FC<{ label: string; value: unknown }> = ({ label, value }) => {
  const isComplex = typeof value === 'object' && value !== null;
  return (
    <div className="flex items-start justify-between gap-3 py-1">
      <span className="text-[11px] font-mono text-muted shrink-0">{label}</span>
      {isComplex ? (
        <pre className="text-[10.5px] font-mono text-ink whitespace-pre-wrap break-words text-right max-w-[190px] leading-snug">
          {formatDisplayValue(value)}
        </pre>
      ) : (
        <span className="text-[11.5px] font-mono text-ink text-right break-words">
          {formatDisplayValue(value)}
        </span>
      )}
    </div>
  );
};

const ValuesList: React.FC<{
  title: string;
  values?: Record<string, any>;
  emptyText: string;
}> = ({ title, values, emptyText }) => {
  const entries = values ? Object.entries(values) : [];
  return (
    <div>
      <div className="ds-eyebrow mb-1.5">{title}</div>
      {entries.length === 0 ? (
        <p className="text-[11.5px] text-muted">{emptyText}</p>
      ) : (
        <div className="rounded-md border border-line bg-subtle/60 px-2.5 py-1 divide-y divide-line/70">
          {entries.map(([key, value]) => (
            <ValueRow key={key} label={key} value={value} />
          ))}
        </div>
      )}
    </div>
  );
};

interface ExecutionDetailsCardProps {
  visit: ExecutionVisit;
  /** Step context label, e.g. "Step 4 of 12" */
  stepLabel?: string;
  /** Hide the node title header when the parent already displays it. */
  hideNodeHeader?: boolean;
  onSelectStep?: (stepIndex: number) => void;
  /** Jump to the state panel at the step immediately before a failure. */
  onInspectStateBefore?: (stepIndex: number) => void;
}

export const ExecutionDetailsCard: React.FC<ExecutionDetailsCardProps> = ({
  visit,
  stepLabel,
  hideNodeHeader = false,
  onSelectStep,
  onInspectStateBefore,
}) => {
  const condition = visit.conditionEvaluation;
  const hasIssues = visit.issues.length > 0;
  const duration = formatDurationMs(visit.durationMs);

  return (
    <div className="space-y-4">
      {!hideNodeHeader && (
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-ink truncate">{visit.nodeTitle}</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted flex-wrap">
                <span className="font-mono">{nodeTypeLabel(visit.nodeType)}</span>
                {stepLabel && <span>· {stepLabel}</span>}
                {visit.iterationNumber !== undefined && (
                  <span>· iteration {visit.iterationNumber}</span>
                )}
                {visit.branchTaken && (
                  <span className="ds-badge ds-badge-accent h-4 px-1.5 text-[10px]">
                    {branchLabelText(visit.branchTaken)}
                  </span>
                )}
              </div>
            </div>
            <ExecutionStatusBadge status={visit.status} />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1">
          <Timer className="w-3 h-3 text-faint" />
          Execution duration
        </span>
        <span className="font-mono text-ink">{duration}</span>
      </div>

      <div>
        <div className="ds-eyebrow mb-1">Execution result</div>
        <p className="text-[12px] text-ink leading-relaxed break-words">{visit.summary}</p>
        {visit.detail && visit.detail !== visit.summary && (
          <p className="text-[11.5px] text-muted leading-relaxed mt-1 break-words">
            {visit.detail}
          </p>
        )}
      </div>

      {condition && (
        <div>
          <div className="ds-eyebrow mb-1.5">Condition evaluation</div>
          <div className="rounded-md border border-line bg-subtle/60 p-2.5 space-y-2">
            <div>
              <div className="text-[10.5px] text-faint mb-0.5">Expression</div>
              <code className="block text-[11.5px] text-ink break-words">
                {condition.expression}
              </code>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {typeof condition.result === 'boolean' && (
                <span
                  className={`ds-badge ${
                    condition.result ? 'ds-badge-ok' : 'ds-badge-warn'
                  }`}
                >
                  {condition.result ? 'TRUE' : 'FALSE'}
                </span>
              )}
              {condition.branchTaken && (
                <span className="ds-badge ds-badge-accent">
                  {condition.branchTaken === 'true' || condition.branchTaken === 'false'
                    ? `${condition.branchTaken.toUpperCase()} branch`
                    : branchLabelText(condition.branchTaken)}
                </span>
              )}
              {condition.branchLabel && (
                <span className="text-[11px] text-muted truncate">
                  → {condition.branchLabel}
                </span>
              )}
            </div>
            <p
              className={`text-[11.5px] leading-snug ${
                condition.error ? 'text-danger' : 'text-ink/85'
              }`}
            >
              {condition.outcomeText}
            </p>
            {condition.error && (
              <p className="text-[11px] font-mono text-danger break-words">
                Evaluation error: {condition.error}
              </p>
            )}
          </div>
        </div>
      )}

      {hasIssues && (
        <div>
          <div className="ds-eyebrow mb-1.5">Errors &amp; warnings</div>
          <div className="space-y-2">
            {visit.issues.map((issue, idx) => (
              <IssueRow key={idx} issue={issue} />
            ))}
          </div>
          {visit.status === 'failed' &&
            visit.stepIndex > 0 &&
            (onInspectStateBefore || onSelectStep) && (
            <button
              type="button"
              onClick={() => {
                const target = visit.stepIndex - 1;
                if (onInspectStateBefore) onInspectStateBefore(target);
                else onSelectStep?.(target);
              }}
              className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-accent hover:text-accent-hover"
            >
              <CornerDownRight className="w-3.5 h-3.5" />
              Inspect state before error (step {visit.stepIndex})
            </button>
          )}
        </div>
      )}

      <ValuesList
        title="Input values"
        values={visit.inputValues}
        emptyText="No input values were passed to this node."
      />

      <ValuesList
        title="Output values"
        values={visit.outputValues}
        emptyText="This node produced no outgoing values."
      />

      {visit.mutations.length > 0 && (
        <div>
          <div className="ds-eyebrow mb-1.5">State changes</div>
          <div className="rounded-md border border-line bg-subtle/60 px-2.5 py-1 divide-y divide-line/70">
            {visit.mutations.map((mutation, idx) => (
              <div key={idx} className="py-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink font-medium truncate">
                    {mutation.entityTitle}
                    <span className="text-muted font-normal">.{mutation.property}</span>
                  </span>
                  <span
                    className={`font-mono shrink-0 ${
                      mutation.deltaText.startsWith('+')
                        ? 'text-ok'
                        : mutation.deltaText.startsWith('-')
                        ? 'text-danger'
                        : 'text-ink'
                    }`}
                  >
                    {mutation.deltaText}
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-[10.5px] text-muted">
                  {formatDisplayValue(mutation.previousValue)} →{' '}
                  {formatDisplayValue(mutation.newValue)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
