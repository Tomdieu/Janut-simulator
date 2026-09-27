import React from 'react';
import { Database, Landmark, Wallet, TrendingUp, CheckCircle2 } from 'lucide-react';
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
      <div className="p-6 text-center text-slate-500 text-xs">
        No state entities configured in this scene. Drag an Entity from the palette to track state.
      </div>
    );
  }

  return (
    <div className="space-y-3 p-4">
      {entityNodes.map((node) => {
        const state = liveEntitiesState[node.id] || (node.type === 'entity' ? node.state : {});
        const isActive = node.id === activeNodeId;
        const balance = state.balance !== undefined ? Number(state.balance) : null;
        const goal = state.goal !== undefined ? Number(state.goal) : null;
        const progressPct =
          balance !== null && goal ? Math.min(100, Math.round((balance / goal) * 100)) : null;

        return (
          <div
            key={node.id}
            onClick={() => onSelectEntity(node.id)}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
              isActive
                ? 'bg-sky-950/40 border-sky-500 ring-1 ring-sky-500 shadow-md shadow-sky-500/10'
                : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-sky-950/80 border border-sky-800 flex items-center justify-center text-sky-400">
                  {node.title.toLowerCase().includes('bank') ? (
                    <Landmark className="w-3.5 h-3.5" />
                  ) : node.title.toLowerCase().includes('wallet') ? (
                    <Wallet className="w-3.5 h-3.5" />
                  ) : (
                    <Database className="w-3.5 h-3.5" />
                  )}
                </div>
                <span className="text-xs font-semibold text-slate-200 truncate">
                  {node.title}
                </span>
              </div>

              {state.status && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                  {state.status}
                </span>
              )}
            </div>

            {/* Balances / Count */}
            {balance !== null && (
              <div className="mt-3 flex items-baseline justify-between font-mono">
                <span className="text-[11px] text-slate-400">Current State</span>
                <span className="text-base font-bold text-sky-300 tabular-nums">
                  {state.currency ? state.currency : ''}
                  {state.currency === '$' ? balance.toFixed(2) : balance}{' '}
                  {state.unit || ''}
                </span>
              </div>
            )}

            {/* Goal Progress bar if applicable */}
            {goal !== null && (
              <div className="mt-2 space-y-1">
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>Target: {state.currency || '$'}{goal} {state.unit || ''}</span>
                  <span className="text-sky-300 font-semibold">{progressPct}%</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-sky-400 h-full transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Capacity if available */}
            {state.capacity !== undefined && (
              <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                <span>Capacity Limit</span>
                <span className="text-slate-300">{state.capacity} {state.unit || 'units'}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
