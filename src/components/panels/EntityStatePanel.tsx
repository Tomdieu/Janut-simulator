import React from 'react';
import { Database, Landmark, Plus, Wallet, X } from 'lucide-react';
import { FlowNode, VariableDeclaration, VariableType, VariableValue } from '../../types/flow';
import { valueToText } from '../../engine/expression';

interface EntityStatePanelProps {
  entityNodes: FlowNode[];
  liveEntitiesState: Record<string, Record<string, any>>;
  sceneVariables?: VariableDeclaration[];
  liveVariables?: Record<string, VariableValue>;
  canModify?: boolean;
  onUpdateSceneVariables?: (next: VariableDeclaration[]) => void;
  activeNodeId: string | null;
  onSelectEntity: (id: string) => void;
}

export const EntityStatePanel: React.FC<EntityStatePanelProps> = ({
  entityNodes,
  liveEntitiesState,
  sceneVariables = [],
  liveVariables = {},
  canModify = false,
  onUpdateSceneVariables,
  activeNodeId,
  onSelectEntity,
}) => {
  const sceneVarNames = new Set(sceneVariables.map((v) => (v.name || '').trim()).filter(Boolean));
  const runtimeOnlyEntries = Object.entries(liveVariables).filter(
    ([name]) => !sceneVarNames.has(name)
  );

  const defaultValueFor = (type: VariableType): VariableValue =>
    type === 'number' ? 0 : type === 'boolean' ? false : '';

  const handleAddSceneVar = () => {
    if (!onUpdateSceneVariables) return;
    onUpdateSceneVariables([
      ...sceneVariables,
      {
        id: `svar-${Date.now()}-${sceneVariables.length}`,
        name: '',
        type: 'number',
        initialValue: 0,
      },
    ]);
  };

  return (
    <div className="divide-y divide-line">
      {/* Variables section */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="ds-eyebrow">Variables</div>
          {canModify && onUpdateSceneVariables && (
            <button type="button" onClick={handleAddSceneVar} className="ds-btn ds-btn-sm">
              <Plus className="w-3 h-3" />
              <span>Add</span>
            </button>
          )}
        </div>

        {sceneVariables.length === 0 && runtimeOnlyEntries.length === 0 && (
          <p className="text-[11.5px] text-muted leading-snug">
            Add scenario variables here or declare them on an Input node. They can be read and updated across the whole flow.
          </p>
        )}

        {sceneVariables.length > 0 && (
          <div className="space-y-2">
            {sceneVariables.map((v, idx) => {
              const liveVal = v.name && Object.prototype.hasOwnProperty.call(liveVariables, v.name.trim())
                ? liveVariables[v.name.trim()]
                : v.initialValue;
              const changed = v.name.trim() && liveVal !== v.initialValue;

              return (
                <div
                  key={v.id || idx}
                  className="rounded-md border border-line bg-subtle/60 p-2 space-y-1.5"
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="varName"
                      value={v.name}
                      onChange={(e) => {
                        if (!onUpdateSceneVariables) return;
                        const next = [...sceneVariables];
                        next[idx] = { ...next[idx], name: e.target.value };
                        onUpdateSceneVariables(next);
                      }}
                      disabled={!canModify || !onUpdateSceneVariables}
                      className="ds-input ds-input-mono flex-1 min-w-0 h-7 text-[11.5px]"
                    />
                    <select
                      value={v.type}
                      onChange={(e) => {
                        if (!onUpdateSceneVariables) return;
                        const nextType = e.target.value as VariableType;
                        const next = [...sceneVariables];
                        next[idx] = {
                          ...next[idx],
                          type: nextType,
                          initialValue: defaultValueFor(nextType),
                        };
                        onUpdateSceneVariables(next);
                      }}
                      disabled={!canModify || !onUpdateSceneVariables}
                      className="ds-select w-[68px] shrink-0 h-7 text-[11px] px-1.5"
                    >
                      <option value="number">num</option>
                      <option value="string">text</option>
                      <option value="boolean">bool</option>
                    </select>
                    {canModify && onUpdateSceneVariables && (
                      <button
                        type="button"
                        aria-label="Remove variable"
                        onClick={() =>
                          onUpdateSceneVariables(sceneVariables.filter((_, i) => i !== idx))
                        }
                        className="ds-icon-btn w-6 h-6 shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {v.type === 'boolean' ? (
                      <select
                        value={v.initialValue ? 'true' : 'false'}
                        onChange={(e) => {
                          if (!onUpdateSceneVariables) return;
                          const next = [...sceneVariables];
                          next[idx] = { ...next[idx], initialValue: e.target.value === 'true' };
                          onUpdateSceneVariables(next);
                        }}
                        disabled={!canModify || !onUpdateSceneVariables}
                        className="ds-select ds-input-mono h-7 text-[11.5px]"
                      >
                        <option value="true">true</option>
                        <option value="false">false</option>
                      </select>
                    ) : (
                      <input
                        type={v.type === 'number' ? 'number' : 'text'}
                        placeholder={v.type === 'number' ? '0' : 'value'}
                        value={String(v.initialValue ?? '')}
                        onChange={(e) => {
                          if (!onUpdateSceneVariables) return;
                          const next = [...sceneVariables];
                          next[idx] = {
                            ...next[idx],
                            initialValue:
                              v.type === 'number'
                                ? e.target.value === ''
                                  ? 0
                                  : Number(e.target.value)
                                : e.target.value,
                          };
                          onUpdateSceneVariables(next);
                        }}
                        disabled={!canModify || !onUpdateSceneVariables}
                        className="ds-input ds-input-mono h-7 text-[11.5px]"
                      />
                    )}
                    {changed && (
                      <span
                        title="Current value at this step"
                        className="ds-badge ds-badge-accent shrink-0 font-mono text-[10.5px]"
                      >
                        → {valueToText(liveVal)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {runtimeOnlyEntries.length > 0 && (
          <div className="pt-1 space-y-1">
            {sceneVariables.length > 0 && (
              <div className="text-[10.5px] font-medium text-faint uppercase tracking-wide pt-1">
                From flow
              </div>
            )}
            <div className="divide-y divide-line rounded-md border border-line overflow-hidden">
              {runtimeOnlyEntries.map(([name, val]) => (
                <div
                  key={name}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-panel text-[11.5px] font-mono"
                >
                  <span className="text-muted truncate">{name}</span>
                  <span className="text-ink font-medium truncate max-w-[130px]">
                    {valueToText(val)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Data stores */}
      {entityNodes.length === 0 ? (
        <div className="p-4 text-[12px] text-muted leading-relaxed">
          No data stores in this model. Add one from the palette to track persistent state.
        </div>
      ) : (
        entityNodes.map((node) => {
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
                    Goal {state.currency || ''}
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
                  {state.capacity}
                  {state.unit ? ` ${state.unit}` : ''}
                </span>
              </div>
            )}

            {(() => {
              const hiddenKeys = new Set([
                'balance',
                'goal',
                'capacity',
                'status',
                'currency',
                'unit',
                'metadata',
              ]);
              const customEntries = Object.entries(state).filter(
                ([k, v]) =>
                  !hiddenKeys.has(k) &&
                  (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean')
              );
              if (customEntries.length === 0) return null;
              return (
                <div className="mt-2 pt-2 border-t border-line/70 space-y-1">
                  {customEntries.map(([k, v]) => (
                    <div
                      key={k}
                      className="flex items-center justify-between gap-2 text-[11px] font-mono"
                    >
                      <span className="text-muted truncate">{k}</span>
                      <span className="text-ink truncate max-w-[140px]">
                        {valueToText(v as VariableValue)}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </button>
        );
      })
      )}
    </div>
  );
};
