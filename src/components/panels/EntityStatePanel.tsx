import React from 'react';
import {
  Database,
  Landmark,
  Wallet,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  GitCommitHorizontal,
  Plus,
  X,
} from 'lucide-react';
import {
  FlowNode,
  Scene,
  SimulationStepRecord,
  VariableDeclaration,
  VariableType,
  VariableValue,
} from '../../types/flow';
import {
  StateVariableRow,
  buildStateVariableRows,
  formatDisplayValue,
  sameValue,
} from '../../engine/executionAnalysis';
import { JsonFieldInput } from './JsonFieldInput';

interface EntityStatePanelProps {
  scene?: Scene;
  entityNodes: FlowNode[];
  liveEntitiesState: Record<string, Record<string, any>>;
  sceneVariables?: VariableDeclaration[];
  liveVariables?: Record<string, VariableValue>;
  canModify?: boolean;
  onUpdateSceneVariables?: (next: VariableDeclaration[]) => void;
  activeNodeId: string | null;
  stepRecords?: SimulationStepRecord[];
  currentStepIndex?: number;
  onSelectEntity: (id: string) => void;
  onSelectStep?: (stepIndex: number) => void;
}

const isComplexValue = (value: unknown) => typeof value === 'object' && value !== null;

const defaultValueFor = (type: VariableType): VariableValue =>
  type === 'number'
    ? 0
    : type === 'boolean'
    ? false
    : type === 'object'
    ? {}
    : type === 'list'
    ? []
    : '';

const ModifierLink: React.FC<{
  modifiedBy?: StateVariableRow['modifiedBy'];
  changedNow: boolean;
  currentStepIndex: number;
  onSelectStep?: (stepIndex: number) => void;
}> = ({ modifiedBy, changedNow, currentStepIndex, onSelectStep }) => {
  if (!modifiedBy) return null;
  const isCurrent = modifiedBy.stepIndex === currentStepIndex;
  return (
    <div className="mt-1 flex items-center gap-1 text-[10.5px] text-muted min-w-0">
      <GitCommitHorizontal className="w-3 h-3 shrink-0 text-faint" />
      {changedNow && isCurrent ? (
        <span className="truncate">Changed by {modifiedBy.nodeTitle} (this step)</span>
      ) : onSelectStep ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectStep(modifiedBy.stepIndex);
          }}
          className="truncate text-left hover:text-accent transition-colors"
          title={`Jump to step ${modifiedBy.stepIndex + 1}`}
        >
          Modified by {modifiedBy.nodeTitle} · step {modifiedBy.stepIndex + 1}
        </button>
      ) : (
        <span className="truncate">
          Modified by {modifiedBy.nodeTitle} · step {modifiedBy.stepIndex + 1}
        </span>
      )}
    </div>
  );
};

const FieldChange: React.FC<{
  row: StateVariableRow;
  currentStepIndex: number;
  onSelectStep?: (stepIndex: number) => void;
}> = ({ row, currentStepIndex, onSelectStep }) => {
  const previous = formatDisplayValue(row.previousValue);
  const current = formatDisplayValue(row.currentValue);
  return (
    <div
      className={`mt-1.5 rounded px-1.5 py-1 ${
        row.changedNow ? 'bg-accent-soft/70 border border-[#bcd6fb]' : 'bg-subtle/70 border border-transparent'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono">
        <span className="text-muted truncate">{row.field}</span>
        <span className="flex items-center gap-1 min-w-0">
          {row.changedNow && (
            <>
              <span className="text-faint line-through truncate max-w-[72px]">{previous}</span>
              <ArrowRight className="w-3 h-3 text-faint shrink-0" />
            </>
          )}
          <span
            className={`text-ink truncate max-w-[105px] ${
              row.changedNow ? 'font-semibold' : ''
            }`}
            title={current}
          >
            {current}
          </span>
        </span>
      </div>
      {row.changedNow && !isComplexValue(row.currentValue) && (
        <ModifierLink
          modifiedBy={row.modifiedBy}
          changedNow={row.changedNow}
          currentStepIndex={currentStepIndex}
          onSelectStep={onSelectStep}
        />
      )}
    </div>
  );
};

export const EntityStatePanel: React.FC<EntityStatePanelProps> = ({
  scene,
  entityNodes,
  liveEntitiesState,
  sceneVariables = [],
  liveVariables = {},
  canModify = false,
  onUpdateSceneVariables,
  activeNodeId,
  stepRecords = [],
  currentStepIndex = 0,
  onSelectEntity,
  onSelectStep,
}) => {
  const effectiveScene =
    scene ||
    ({
      id: 'local',
      title: 'Local',
      subtitle: '',
      description: '',
      category: 'Custom',
      flowchartType: 'process',
      nodes: entityNodes,
      edges: [],
    } as Scene);

  const rows = buildStateVariableRows(
    effectiveScene,
    stepRecords,
    currentStepIndex,
    liveEntitiesState
  );
  const stateRows = rows.filter((row) => row.kind === 'state');
  const variableRows = rows.filter((row) => row.kind === 'variable');

  // Keep every store node from the scene, plus any store present in state snapshots.
  const groupOrder: string[] = [];
  entityNodes.forEach((node) => groupOrder.push(node.id));
  stateRows.forEach((row) => {
    if (!groupOrder.includes(row.groupId)) groupOrder.push(row.groupId);
  });

  const sceneVarNames = new Set(
    sceneVariables.map((v) => (v.name || '').trim()).filter(Boolean)
  );
  const runtimeOnlyEntries = Object.entries(liveVariables).filter(
    ([name]) => !sceneVarNames.has(name)
  );
  const runtimeVariableRows = variableRows.filter((row) => !sceneVarNames.has(row.field));
  const runtimeRowNames = new Set(runtimeVariableRows.map((row) => row.field));
  const plainRuntimeEntries = runtimeOnlyEntries.filter(
    ([name]) => !runtimeRowNames.has(name)
  );
  const stepVariables = stepRecords[currentStepIndex]?.variablesSnapshot || liveVariables;

  const hasVariablesSection =
    sceneVariables.length > 0 ||
    runtimeVariableRows.length > 0 ||
    runtimeOnlyEntries.length > 0 ||
    stepRecords.length > 0;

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

  if (groupOrder.length === 0 && !hasVariablesSection) {
    return (
      <div className="p-5 text-[12.5px] text-muted leading-relaxed">
        No data stores in this model. Add one from the palette to track state.
      </div>
    );
  }

  return (
    <div className="divide-y divide-line">
      {stepRecords.length > 0 && onSelectStep && (
        <div className="flex items-center justify-between gap-2 px-4 py-2">
          <span className="text-[11px] font-mono text-muted">
            State at step {currentStepIndex + 1} / {stepRecords.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="Previous step"
              disabled={currentStepIndex <= 0}
              onClick={() => onSelectStep(currentStepIndex - 1)}
              className="ds-icon-btn w-6 h-6 disabled:opacity-35 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Next step"
              disabled={currentStepIndex >= stepRecords.length - 1}
              onClick={() => onSelectStep(currentStepIndex + 1)}
              className="ds-icon-btn w-6 h-6 disabled:opacity-35 disabled:pointer-events-none"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {groupOrder.length === 0 && (
        <div className="px-4 py-3 text-[12px] text-muted">
          No data stores in this model.
        </div>
      )}

      {groupOrder.map((groupId) => {
        const node = entityNodes.find((n) => n.id === groupId);
        const groupRows = stateRows.filter((row) => row.groupId === groupId);
        const title = node?.title || groupRows[0]?.groupTitle || groupId;
        const isActive = node?.id === activeNodeId;
        const balanceRow = groupRows.find((row) => row.field === 'balance');
        const goalRow = groupRows.find((row) => row.field === 'goal');
        const statusRow = groupRows.find((row) => row.field === 'status');
        const balance =
          balanceRow && balanceRow.currentValue !== undefined
            ? Number(balanceRow.currentValue)
            : null;
        const goal =
          goalRow && goalRow.currentValue !== undefined ? Number(goalRow.currentValue) : null;
        const status = statusRow?.currentValue;
        const currencyRow = groupRows.find((row) => row.field === 'currency');
        const unitRow = groupRows.find((row) => row.field === 'unit');
        const currency = currencyRow ? String(currencyRow.currentValue || '') : '';
        const unit = unitRow ? String(unitRow.currentValue || '') : '';
        const progressPct =
          balance !== null && goal ? Math.min(100, Math.round((balance / goal) * 100)) : null;
        const otherRows = groupRows.filter(
          (row) => !['balance', 'goal', 'status', 'currency', 'unit'].includes(row.field)
        );
        const changedBalance = balanceRow?.changedNow;

        return (
          <div
            key={groupId}
            role={node ? 'button' : undefined}
            tabIndex={node ? 0 : undefined}
            onClick={() => node && onSelectEntity(node.id)}
            onKeyDown={(e) => {
              if (node && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onSelectEntity(node.id);
              }
            }}
            className={`w-full text-left px-4 py-3.5 transition-colors ${
              isActive ? 'bg-accent-soft/60' : 'hover:bg-subtle'
            } ${node ? 'cursor-pointer' : ''}`}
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
                  {title.toLowerCase().includes('bank') ? (
                    <Landmark className="w-3.5 h-3.5" />
                  ) : title.toLowerCase().includes('wallet') ? (
                    <Wallet className="w-3.5 h-3.5" />
                  ) : (
                    <Database className="w-3.5 h-3.5" />
                  )}
                </span>
                <span className="text-[12.5px] font-medium text-ink truncate">{title}</span>
              </div>

              {status !== undefined && status !== '' && (
                <span className="ds-badge shrink-0 max-w-[110px] truncate">
                  {formatDisplayValue(status)}
                </span>
              )}
            </div>

            {balance !== null && (
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <span className="text-[11.5px] text-muted">Balance</span>
                <span className="flex items-baseline gap-1.5 min-w-0">
                  {changedBalance && (
                    <span className="text-[10.5px] font-mono text-faint line-through truncate">
                      {currency}
                      {Number(balanceRow?.previousValue ?? 0).toFixed(currency === '$' ? 2 : 0)}
                    </span>
                  )}
                  <span
                    className={`text-[15px] font-semibold font-mono tabular-nums ${
                      changedBalance ? 'text-accent' : 'text-ink'
                    }`}
                  >
                    {currency}
                    {currency === '$' ? balance.toFixed(2) : balance}
                    {unit ? ` ${unit}` : ''}
                  </span>
                </span>
              </div>
            )}

            {balanceRow?.changedNow && (
              <ModifierLink
                modifiedBy={balanceRow.modifiedBy}
                changedNow={balanceRow.changedNow}
                currentStepIndex={currentStepIndex}
                onSelectStep={onSelectStep}
              />
            )}

            {goal !== null && (
              <div className="mt-2 space-y-1.5">
                <div className="flex justify-between text-[11px] text-muted font-mono">
                  <span>
                    Goal {currency || '$'}
                    {goal} {unit}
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

            {otherRows.map((row) => (
              <FieldChange
                key={row.field}
                row={row}
                currentStepIndex={currentStepIndex}
                onSelectStep={onSelectStep}
              />
            ))}
          </div>
        );
      })}

      {hasVariablesSection && (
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

          {sceneVariables.length === 0 && runtimeVariableRows.length === 0 && runtimeOnlyEntries.length === 0 && (
            <p className="text-[11.5px] text-muted leading-snug">
              Add scenario variables here or declare them on an Input node. They can be read and
              updated across the whole flow.
            </p>
          )}

          {sceneVariables.length > 0 && (
            <div className="space-y-2">
              {sceneVariables.map((v, idx) => {
                const name = (v.name || '').trim();
                const liveVal =
                  name && Object.prototype.hasOwnProperty.call(stepVariables, name)
                    ? stepVariables[name]
                    : v.initialValue;
                const changed = Boolean(name) && !sameValue(liveVal, v.initialValue);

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
                        <option value="object">json</option>
                        <option value="list">list</option>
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
                      {v.type === 'object' || v.type === 'list' ? (
                        <JsonFieldInput
                          value={v.initialValue}
                          rows={4}
                          disabled={!canModify || !onUpdateSceneVariables}
                          onChange={(parsed) => {
                            if (!onUpdateSceneVariables) return;
                            const next = [...sceneVariables];
                            next[idx] = { ...next[idx], initialValue: parsed as any };
                            onUpdateSceneVariables(next);
                          }}
                        />
                      ) : v.type === 'boolean' ? (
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
                          → {formatDisplayValue(liveVal)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {runtimeVariableRows.length > 0 && (
            <div className="pt-1 space-y-1.5">
              <div className="text-[10.5px] font-medium text-faint uppercase tracking-wide">
                From flow
              </div>
              {runtimeVariableRows.map((row) => (
                <div
                  key={`${row.groupId}-${row.field}`}
                  className={`rounded-md border px-2.5 py-2 ${
                    row.changedNow
                      ? 'border-[#bcd6fb] bg-accent-soft/60'
                      : 'border-line bg-subtle/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11.5px] font-mono">
                    <span className="text-muted truncate">{row.field}</span>
                    <span className="flex items-center gap-1 min-w-0">
                      {row.changedNow && (
                        <>
                          <span className="text-faint line-through">
                            {formatDisplayValue(row.previousValue)}
                          </span>
                          <ArrowRight className="w-3 h-3 text-faint shrink-0" />
                        </>
                      )}
                      <span className={`text-ink ${row.changedNow ? 'font-semibold' : ''}`}>
                        {formatDisplayValue(row.currentValue)}
                      </span>
                    </span>
                  </div>
                  <ModifierLink
                    modifiedBy={row.modifiedBy}
                    changedNow={row.changedNow}
                    currentStepIndex={currentStepIndex}
                    onSelectStep={onSelectStep}
                  />
                </div>
              ))}
            </div>
          )}

          {plainRuntimeEntries.length > 0 && (
            <div className="pt-1 space-y-1">
              {runtimeVariableRows.length > 0 && (
                <div className="text-[10.5px] font-medium text-faint uppercase tracking-wide pt-1">
                  Live
                </div>
              )}
              <div className="divide-y divide-line rounded-md border border-line overflow-hidden">
                {plainRuntimeEntries.map(([name, val]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-panel text-[11.5px] font-mono"
                  >
                    <span className="text-muted truncate">{name}</span>
                    <span className="text-ink font-medium truncate max-w-[130px]">
                      {formatDisplayValue(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
