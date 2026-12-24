import React from 'react';
import { Database, Landmark, Wallet } from 'lucide-react';
import { FlowNode } from '../../types/flow';

interface EntityStatePanelProps {
  entityNodes: FlowNode[];
  liveEntitiesState: Record<string, Record<string, any>>;
  activeNodeId: string | null;
  onSelectEntity: (id: string) => void;
}

export const EntityStatePanel: React.FC<EntityStatePanelProps> = ({
  entityNodes,
  liveEntitiesState,
  activeNodeId,
  onSelectEntity,
}) => {
  if (entityNodes.length === 0) {
    return (
      <div className="p-5 text-[12.5px] text-muted leading-relaxed">
        No data stores in this model. Add one from the palette to track state.
      </div>
    );
  }

  return (
    <div className="divide-y divide-line">
      {entityNodes.map((node) => {
        const state = liveEntitiesState[node.id] || (node.type === 'entity' ? node.state : {});
        const isActive = node.id === activeNodeId;
        const balance = state.balance !== undefined ? Number(state.balance) : null;
        const goal = state.goal !== undefined ? Number(state.goal) : null;
        const progressPct =
          balance !== null && goal ? Math.min(100, Math.round((balance / goal) * 100)) : null;

        return (
          <button
            key={node.id}
            onClick={() => onSelectEntity(node.id)}
            className={`w-full text-left px-4 py-3.5 transition-colors ${
              isActive ? 'bg-accent-soft/60' : 'hover:bg-subtle'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-6 h-6 rounded-[5px] border flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'border-[#bcd6fb] bg-panel text-accent'
                      : 'border-line bg-subtle text-muted'
                  }`}
                >
                  {node.title.toLowerCase().includes('bank') ? (
                    <Landmark className="w-3.5 h-3.5" />
                  ) : node.title.toLowerCase().includes('wallet') ? (
                    <Wallet className="w-3.5 h-3.5" />
                  ) : (
                    <Database className="w-3.5 h-3.5" />
                  )}
                </span>
                <span className="text-[12.5px] font-medium text-ink truncate">{node.title}</span>
              </div>

              {state.status && (
                <span className="ds-badge shrink-0 max-w-[110px] truncate">{state.status}</span>
              )}
            </div>

            {balance !== null && (
              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="text-[11.5px] text-muted">Balance</span>
                <span className="text-[15px] font-semibold text-ink font-mono tabular-nums">
                  {state.currency ? state.currency : ''}
                  {state.currency === '$' ? balance.toFixed(2) : balance}
                  {state.unit ? ` ${state.unit}` : ''}
                </span>
              </div>
            )}

            {goal !== null && (
              <div className="mt-2 space-y-1.5">
                <div className="flex justify-between text-[11px] text-muted font-mono">
                  <span>
                    Goal {state.currency || '$'}
                    {goal} {state.unit || ''}
                  </span>
                  <span className="text-ink">{progressPct}%</span>
                </div>
                <div className="w-full bg-inset h-1 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isActive ? 'bg-accent' : 'bg-ink/70'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {state.capacity !== undefined && (
              <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-muted">
                <span>Capacity</span>
                <span className="text-ink">
                  {state.capacity} {state.unit || 'units'}
                </span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
};
