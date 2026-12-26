import React from 'react';
import { AlertCircle, AlertTriangle, ArrowRight, CheckCircle2, Timer } from 'lucide-react';
import { NodeExecutionStatus, SimulationStepRecord, StateMutation } from '../../types/flow';
import { branchLabelText } from './ExecutionDetailsCard';
import {
  formatDurationMs,
  getStepIssues,
  getStepStatus,
  getStepVisits,
  issueCategoryLabel,
} from '../../engine/executionAnalysis';

interface ExecutionTracePanelProps {
  stepRecords: SimulationStepRecord[];
  currentStepIndex: number;
  onSelectStep: (stepIndex: number) => void;
}

function MutationList({ mutations }: { mutations: StateMutation[] }) {
  if (mutations.length === 0) return null;
  return (
    <div className="mt-2 pl-2 border-l border-line space-y-1">
      {mutations.map((mut, mIdx) => {
        const isVar = mut.entityId === '__vars__';
        return (
          <div
            key={mIdx}
            className="flex items-center justify-between gap-2 text-[10.5px] font-mono text-muted"
          >
            <span className="truncate flex items-center gap-1">
              {isVar ? (
                <span className="px-1 rounded bg-accent-soft text-accent text-[9.5px] font-medium">
                  var
                </span>
              ) : null}
              <span className="truncate">{isVar ? mut.property : mut.entityTitle}</span>
            </span>
            <span
              className={`font-medium shrink-0 ${
                mut.deltaText.startsWith('+')
                  ? 'text-ok'
                  : mut.deltaText.startsWith('-')
                  ? 'text-danger'
                  : 'text-ink'
              }`}
            >
              {isVar && mut.deltaText.startsWith(`${mut.property}: `)
                ? mut.deltaText.slice(mut.property.length + 2)
                : isVar && mut.deltaText.startsWith(`${mut.property} = `)
                ? mut.deltaText.slice(mut.property.length + 3)
                : mut.deltaText}
            </span>
          </div>
        );
      })}
    </div>
  );
}

const TraceStatusIcon: React.FC<{ status: NodeExecutionStatus }> = ({ status }) =>
  status === 'failed' ? (
    <AlertCircle className="w-3.5 h-3.5 text-danger shrink-0" />
  ) : status === 'warning' ? (
    <AlertTriangle className="w-3.5 h-3.5 text-warn shrink-0" />
  ) : (
    <CheckCircle2 className="w-3.5 h-3.5 text-ok/70 shrink-0" />
  );

export const ExecutionTracePanel: React.FC<ExecutionTracePanelProps> = ({
  stepRecords,
  currentStepIndex,
  onSelectStep,
}) => {
  if (stepRecords.length === 0) {
    return (
      <div className="p-5 text-[12.5px] text-muted leading-relaxed">
        No compiled steps yet. Add nodes and edges to the canvas.
      </div>
    );
  }

  return (
    <div className="divide-y divide-line">
      {stepRecords.map((step, idx) => {
        const isCurrent = idx === currentStepIndex;
        const isPassed = idx < currentStepIndex;
        const visits = getStepVisits(step, idx);
        const stepStatus = getStepStatus(step);
        const stepIssues = getStepIssues(step);
        const isParallelWave = visits.length > 1;

        return (
          <button
            key={idx}
            onClick={() => onSelectStep(idx)}
            className={`w-full text-left px-4 py-3 transition-colors ${
              isCurrent
                ? stepStatus === 'failed'
                  ? 'bg-danger-soft/60'
                  : 'bg-accent-soft/60'
                : isPassed
                ? stepStatus === 'failed'
                  ? 'bg-danger-soft/20 hover:bg-danger-soft/40'
                  : 'hover:bg-subtle'
                : 'opacity-55 hover:opacity-100 hover:bg-subtle'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[10px] font-medium shrink-0 border ${
                    isCurrent
                      ? stepStatus === 'failed'
                        ? 'bg-danger border-danger text-white'
                        : 'bg-accent border-accent text-white'
                      : isPassed
                      ? 'bg-inset border-line text-muted'
                      : 'bg-panel border-line text-faint'
                  }`}
                >
                  {idx + 1}
                </span>
                <span
                  className={`text-[12.5px] truncate ${
                    isCurrent ? 'font-medium text-ink' : 'text-ink/85'
                  }`}
                >
                  {stepIssues.length > 0 && !isParallelWave ? (
                    stepStatus === 'failed' ? (
                      <AlertCircle className="inline w-3.5 h-3.5 text-danger mr-1 relative -top-px" />
                    ) : (
                      <AlertTriangle className="inline w-3.5 h-3.5 text-warn mr-1 relative -top-px" />
                    )
                  ) : null}
                  {isParallelWave ? 'Parallel branches' : step.nodeTitle}
                </span>
              </div>

              <span className="flex items-center gap-1 shrink-0">
                {step.branchTaken && (
                  <span className="ds-badge ds-badge-accent h-4 px-1.5 text-[9.5px]">
                    {branchLabelText(step.branchTaken)}
                  </span>
                )}
                <TraceStatusIcon status={stepStatus} />
              </span>
            </div>

            {isParallelWave ? (
              <div className="pl-7 space-y-2.5">
                {visits.map((visit, vIdx) => (
                  <div key={`${visit.nodeId}-${vIdx}`} className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-medium text-ink truncate">
                        {visit.nodeTitle}
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {visit.token?.amount !== undefined && (
                          <span className="font-mono text-[10.5px] text-muted">
                            {visit.token.amount >= 0 ? '+' : ''}
                            {visit.token.amount}
                          </span>
                        )}
                        <TraceStatusIcon status={visit.status} />
                      </span>
                    </div>
                    <p className="text-[11px] text-muted leading-relaxed">{visit.summary}</p>
                    {visit.issues.length > 0 && (
                      <p
                        className={`text-[10.5px] leading-snug mt-0.5 break-words ${
                          visit.status === 'failed' ? 'text-danger' : 'text-warn'
                        }`}
                      >
                        {issueCategoryLabel(visit.issues[0].category)}: {visit.issues[0].message}
                      </p>
                    )}
                    <MutationList mutations={visit.mutations} />
                  </div>
                ))}
              </div>
            ) : (
              <>
                <p
                  className={`text-[11.5px] leading-relaxed pl-7 ${
                    isCurrent ? 'text-ink/80' : 'text-muted/90'
                  }`}
                >
                  {step.summary}
                </p>

                {step.conditionEvaluation && (
                  <div className="mt-1.5 ml-7 rounded border border-line bg-panel/70 px-2 py-1.5 text-[10.5px] space-y-0.5">
                    <div className="font-mono text-ink break-words">
                      {step.conditionEvaluation.expression}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {typeof step.conditionEvaluation.result === 'boolean' && (
                        <span
                          className={`ds-badge h-4 px-1.5 text-[9.5px] ${
                            step.conditionEvaluation.result
                              ? 'ds-badge-ok'
                              : 'ds-badge-warn'
                          }`}
                        >
                          {step.conditionEvaluation.result ? 'TRUE' : 'FALSE'}
                        </span>
                      )}
                      <span
                        className={`truncate ${
                          step.conditionEvaluation.error ? 'text-danger' : 'text-muted'
                        }`}
                      >
                        {step.conditionEvaluation.outcomeText}
                      </span>
                    </div>
                  </div>
                )}

                {step.token?.amount !== undefined && (
                  <div className="mt-1.5 pl-7 flex items-center gap-1.5 font-mono text-[11px] text-ink">
                    <ArrowRight className="w-3 h-3 text-faint" />
                    <span>${step.token.amount}</span>
                  </div>
                )}

                {step.issues && step.issues.length > 0 && (
                  <div className="mt-1.5 ml-7 space-y-1">
                    {step.issues.map((issue, iIdx) => (
                      <div
                        key={iIdx}
                        className={`text-[10.5px] leading-snug break-words ${
                          issue.severity === 'error' ? 'text-danger' : 'text-warn'
                        }`}
                      >
                        <span className="font-medium">
                          {issueCategoryLabel(issue.category)}:
                        </span>{' '}
                        {issue.message}
                      </div>
                    ))}
                  </div>
                )}

                {step.durationMs !== undefined && (
                  <div className="mt-1.5 pl-7 flex items-center gap-1 font-mono text-[10px] text-faint">
                    <Timer className="w-2.5 h-2.5" />
                    <span>{formatDurationMs(step.durationMs)}</span>
                  </div>
                )}

                <div className="ml-7">
                  <MutationList mutations={step.mutations} />
                </div>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
};
