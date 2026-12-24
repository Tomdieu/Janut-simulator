import React from 'react';
import { ArrowRight } from 'lucide-react';
import { SimulationStepRecord, StateMutation } from '../../types/flow';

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
        const parallelVisits = step.parallelSteps || [];

        return (
          <button
            key={idx}
            onClick={() => onSelectStep(idx)}
            className={`w-full text-left px-4 py-3 transition-colors ${
              isCurrent
                ? 'bg-accent-soft/60'
                : isPassed
                ? 'hover:bg-subtle'
                : 'opacity-55 hover:opacity-100 hover:bg-subtle'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[10px] font-medium shrink-0 border ${
                    isCurrent
                      ? 'bg-accent border-accent text-white'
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
                  {parallelVisits.length > 1 ? 'Parallel branches' : step.nodeTitle}
                </span>
              </div>

              {step.branchTaken && (
                <span className="ds-badge ds-badge-accent shrink-0">
                  {step.branchTaken === 'parallel' ? 'Parallel' : step.branchTaken}
                </span>
              )}
            </div>

            {parallelVisits.length > 1 ? (
              <div className="pl-7 space-y-2">
                {parallelVisits.map((visit, vIdx) => (
                  <div key={`${visit.nodeId}-${vIdx}`} className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-medium text-ink truncate">
                        {visit.nodeTitle}
                      </span>
                      {visit.token?.amount !== undefined && (
                        <span className="font-mono text-[10.5px] text-muted shrink-0">
                          {visit.token.amount >= 0 ? '+' : ''}
                          {visit.token.amount}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted leading-relaxed">{visit.summary}</p>
                    <MutationList mutations={visit.mutations} />
                  </div>
                ))}
              </div>
            ) : (
              <>
                <p
                  className={`text-[11.5px] leading-relaxed pl-7 ${
                    isCurrent ? 'text-muted' : 'text-muted/90'
                  }`}
                >
                  {step.summary}
                </p>

                {step.token?.amount !== undefined && (
                  <div className="mt-1.5 pl-7 flex items-center gap-1.5 font-mono text-[11px] text-ink">
                    <ArrowRight className="w-3 h-3 text-faint" />
                    <span>${step.token.amount}</span>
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
