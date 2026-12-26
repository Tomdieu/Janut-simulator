import React from 'react';
import { Activity, ArrowRight, ClipboardList } from 'lucide-react';
import { SimulationStatus, SimulationStepRecord } from '../../types/flow';
import {
  getStepVisits,
  getStepVariablesBefore,
  formatDisplayValue,
  sameValue,
} from '../../engine/executionAnalysis';
import { ExecutionDetailsCard } from './ExecutionDetailsCard';

interface ExecutionInspectorPanelProps {
  stepRecords: SimulationStepRecord[];
  currentStepIndex: number;
  simulationStatus: SimulationStatus;
  onSelectStep: (stepIndex: number) => void;
  onInspectStateBefore?: (stepIndex: number) => void;
  onOpenSummary?: () => void;
}

const simulationStatusLabel: Record<SimulationStatus, string> = {
  idle: 'Idle',
  running: 'Running',
  paused: 'Paused',
  completed: 'Completed',
};

export const ExecutionInspectorPanel: React.FC<ExecutionInspectorPanelProps> = ({
  stepRecords,
  currentStepIndex,
  simulationStatus,
  onSelectStep,
  onInspectStateBefore,
  onOpenSummary,
}) => {
  const step = stepRecords[currentStepIndex];
  const visits = step ? getStepVisits(step, currentStepIndex) : [];
  const previousVariables = getStepVariablesBefore(stepRecords, currentStepIndex);
  const stepVars = step?.variablesSnapshot;
  const variables = stepVars
    ? Object.entries(stepVars).map(([name, value]) => ({
        name,
        value,
        previousValue: previousVariables[name],
      }))
    : [];
  const statusBadgeClass =
    simulationStatus === 'running'
      ? 'ds-badge ds-badge-accent'
      : simulationStatus === 'completed'
      ? 'ds-badge ds-badge-ok'
      : simulationStatus === 'paused'
      ? 'ds-badge ds-badge-warn'
      : 'ds-badge';

  if (stepRecords.length === 0) {
    return (
      <div className="p-5 text-[12.5px] text-muted leading-relaxed">
        No compiled steps yet. Add nodes and edges to the canvas to inspect execution.
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`${statusBadgeClass} inline-flex items-center gap-1`}>
            <Activity className="w-3 h-3" />
            {simulationStatusLabel[simulationStatus]}
          </span>
          <span className="text-[11px] font-mono text-muted">
            Step {stepRecords.length > 0 ? currentStepIndex + 1 : 0} / {stepRecords.length}
          </span>
        </div>
        {onOpenSummary && (
          <button
            type="button"
            onClick={onOpenSummary}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:text-accent-hover"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Summary
          </button>
        )}
      </div>

      <div className="space-y-4">
        {visits.map((visit, index) => (
          <div
            key={`${visit.nodeId}-${index}`}
            className={index > 0 ? 'pt-4 border-t border-line' : undefined}
          >
            {visits.length > 1 && (
              <div className="ds-eyebrow mb-2">Parallel branch {index + 1}</div>
            )}
            <ExecutionDetailsCard
              visit={visit}
              stepLabel={`Step ${currentStepIndex + 1}`}
              onSelectStep={onSelectStep}
              onInspectStateBefore={onInspectStateBefore}
            />
          </div>
        ))}
      </div>

      <div className="pt-4 border-t border-line">
        <div className="ds-eyebrow mb-1.5">Variables</div>
        {variables.length === 0 ? (
          <p className="text-[11.5px] text-muted leading-relaxed">
            No runtime variables in this step. Loop and token variables appear here when the flow
            declares them.
          </p>
        ) : (
          <div className="rounded-md border border-line bg-subtle/60 px-2.5 py-1 divide-y divide-line/70">
            {variables.map(({ name, value, previousValue }) => {
              const changed = !sameValue(previousValue, value);
              return (
                <div
                  key={name}
                  className="flex items-center justify-between gap-3 py-1 text-[11.5px]"
                >
                  <span className="font-mono text-muted">{name}</span>
                  <span className="flex items-center gap-1 font-mono text-ink text-right break-words">
                    {changed && previousValue !== undefined && (
                      <>
                        <span className="text-faint line-through text-[10.5px]">
                          {formatDisplayValue(previousValue)}
                        </span>
                        <ArrowRight className="w-3 h-3 text-faint shrink-0" />
                      </>
                    )}
                    <span className={changed ? 'font-semibold' : ''}>
                      {formatDisplayValue(value)}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
