import React from 'react';
import {
  CheckCircle,
  ArrowRight,
  Sparkles,
  GitBranch,
  CornerDownRight,
} from 'lucide-react';
import { SimulationStepRecord } from '../../types/flow';

interface ExecutionTracePanelProps {
  stepRecords: SimulationStepRecord[];
  currentStepIndex: number;
  onSelectStep: (stepIndex: number) => void;
}

export const ExecutionTracePanel: React.FC<ExecutionTracePanelProps> = ({
  stepRecords,
  currentStepIndex,
  onSelectStep,
}) => {
  if (stepRecords.length === 0) {
    return (
      <div className="p-6 text-center text-slate-500 text-xs">
        Simulation has not been compiled or has no steps.
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      {stepRecords.map((step, idx) => {
        const isCurrent = idx === currentStepIndex;
        const isPassed = idx < currentStepIndex;

        return (
          <div
            key={idx}
            onClick={() => onSelectStep(idx)}
            className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
              isCurrent
                ? 'bg-sky-950/40 border-sky-500 ring-1 ring-sky-500 shadow-md shadow-sky-500/10'
                : isPassed
                ? 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700 opacity-80'
                : 'bg-slate-950/40 border-slate-800/40 text-slate-500 hover:border-slate-800'
            }`}
          >
            {/* Step header */}
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[10px] font-bold ${
                    isCurrent
                      ? 'bg-sky-500 text-slate-950'
                      : isPassed
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-slate-900 text-slate-600'
                  }`}
                >
                  {idx + 1}
                </span>
                <span
                  className={`font-semibold truncate max-w-[140px] ${
                    isCurrent ? 'text-white' : 'text-slate-300'
                  }`}
                >
                  {step.nodeTitle}
                </span>
              </div>

              {step.branchTaken && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800/60">
                  Branch {step.branchTaken}
                </span>
              )}
            </div>

            {/* Step summary */}
            <p
              className={`leading-relaxed text-[11px] ${
                isCurrent ? 'text-slate-200' : 'text-slate-400'
              }`}
            >
              {step.summary}
            </p>

            {/* Token transferred info */}
            {step.token?.amount !== undefined && (
              <div className="mt-2 flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
                <ArrowRight className="w-3 h-3 text-slate-500" />
                <span>Transferred: ${step.token.amount}</span>
              </div>
            )}

            {/* State Mutations */}
            {step.mutations.length > 0 && (
              <div className="mt-2 pt-2 border-t border-slate-800/70 space-y-1">
                {step.mutations.map((mut, mIdx) => (
                  <div
                    key={mIdx}
                    className="flex items-center justify-between text-[10px] font-mono text-slate-400"
                  >
                    <span className="truncate">{mut.entityTitle}:</span>
                    <span
                      className={`font-bold ${
                        mut.deltaText.startsWith('+')
                          ? 'text-emerald-400'
                          : mut.deltaText.startsWith('-')
                          ? 'text-amber-400'
                          : 'text-sky-300'
                      }`}
                    >
                      {mut.deltaText}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
