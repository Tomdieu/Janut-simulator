import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import {
  ConditionOperator,
  DecisionRuleClause,
  FlowNode,
  SimulationStepRecord,
  Swimlane,
  VariableDeclaration,
  VariableType,
} from '../../types/flow';
import { buildDecisionExpression, getDecisionParenBalance } from '../../engine/expression';
import { getNodeExecutions } from '../../engine/executionAnalysis';
import { AvailableVariableInfo, VariableChips } from './VariableChips';
import { JsonFieldInput } from './JsonFieldInput';
import { HttpRequestPanel } from './HttpRequestPanel';
import { ExecutionDetailsCard, ExecutionStatusBadge } from './ExecutionDetailsCard';

type StateFieldKind = 'number' | 'string' | 'boolean' | 'json';

interface NodeInspectorPanelProps {
  node: FlowNode;
  swimlanes?: Swimlane[];
  availableVariables?: AvailableVariableInfo[];
  canModify?: boolean;
  stepRecords?: SimulationStepRecord[];
  currentStepIndex?: number;
  onSelectStep?: (stepIndex: number) => void;
  onInspectStateBefore?: (stepIndex: number) => void;
  onUpdateNode: (updated: FlowNode) => void;
  onDeleteNode: (id: string) => void;
  onClose: () => void;
  onForkScene?: () => void;
}

export const NodeInspectorPanel: React.FC<NodeInspectorPanelProps> = ({
  node,
  swimlanes,
  availableVariables = [],
  canModify = true,
  stepRecords = [],
  currentStepIndex = 0,
  onSelectStep,
  onInspectStateBefore,
  onUpdateNode,
  onDeleteNode,
  onClose,
  onForkScene,
}) => {
  const executions = getNodeExecutions(stepRecords, node.id, currentStepIndex);
  const latestExecution = executions[executions.length - 1];
  const handleChange = (fields: Partial<FlowNode>) => {
    if (!canModify) return;
    onUpdateNode({ ...node, ...fields } as FlowNode);
  };

  const assignments = ((node as any).assignments || []) as Array<{
    target: string;
    expression: string;
  }>;
  const updateAssignments = (next: Array<{ target: string; expression: string }>) => {
    handleChange({ assignments: next } as any);
  };

  const isProcessNode = node.type === 'process' || node.type === 'action';

  const moveAssignment = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= assignments.length) return;
    const next = [...assignments];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    updateAssignments(next);
  };

  const renderOperationsBlock = (title: string, addLabel: string, helperText: React.ReactNode) => (
    <div className="space-y-3 pt-4 border-t border-line">
      <div className="flex items-center justify-between gap-2">
        <div className="ds-eyebrow">{title}</div>
        {canModify && (
          <button
            type="button"
            onClick={() => updateAssignments([...assignments, { target: '', expression: '' }])}
            className="ds-btn ds-btn-sm"
          >
            <Plus className="w-3 h-3" />
            <span>{addLabel}</span>
          </button>
        )}
      </div>

      {assignments.length === 0 ? (
        <p className="text-[11px] text-muted leading-snug">{helperText}</p>
      ) : (
        <p className="text-[11px] text-muted leading-snug">
          Runs in order from top to bottom. Later operations can use values computed above.
        </p>
      )}

      {assignments.map((assignment, index) => (
        <div key={index} className="space-y-1.5 rounded-md border border-line bg-subtle/60 p-2.5">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono font-semibold text-faint w-4 shrink-0 text-center">
              {index + 1}
            </span>
            <input
              type="text"
              placeholder={isProcessNode ? 'target (e.g. total or store.count)' : 'varName or store.field'}
              value={assignment.target}
              onChange={(e) => {
                const next = [...assignments];
                next[index] = { ...next[index], target: e.target.value };
                updateAssignments(next);
              }}
              disabled={!canModify}
              className="ds-input ds-input-mono flex-1 min-w-0 h-8"
            />
            {canModify && assignments.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Move operation up"
                  disabled={index === 0}
                  onClick={() => moveAssignment(index, index - 1)}
                  className="ds-icon-btn w-6 h-6 shrink-0 disabled:opacity-30"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  aria-label="Move operation down"
                  disabled={index === assignments.length - 1}
                  onClick={() => moveAssignment(index, index + 1)}
                  className="ds-icon-btn w-6 h-6 shrink-0 disabled:opacity-30"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
              </>
            )}
            {canModify && (
              <button
                type="button"
                aria-label="Remove operation"
                onClick={() => updateAssignments(assignments.filter((_, i) => i !== index))}
                className="ds-icon-btn w-6 h-6 shrink-0 hover:text-danger"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-mono text-faint w-4 shrink-0 text-center">=</span>
            <input
              type="text"
              placeholder={isProcessNode ? 'expression (e.g. qty * price)' : 'expression (e.g. count + 1)'}
              value={assignment.expression}
              onChange={(e) => {
                const next = [...assignments];
                next[index] = { ...next[index], expression: e.target.value };
                updateAssignments(next);
              }}
              disabled={!canModify}
              className="ds-input ds-input-mono flex-1 min-w-0 h-8"
            />
          </div>
        </div>
      ))}

      <VariableChips variables={availableVariables} />

      {(node.type === 'data_store' || node.type === 'entity') && assignments.length > 0 && (
        <p className="text-[11px] text-muted leading-snug">
          This store uses explicit updates, so the incoming token amount is not added automatically.
        </p>
      )}
    </div>
  );

  return (
    <div className="text-[13px]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-10 border-b border-line sticky top-0 bg-panel z-10">
        <span className="text-[13px] font-medium text-ink">Node inspector</span>
        <button onClick={onClose} className="ds-icon-btn w-7 h-7" aria-label="Close inspector">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-5">
        {!canModify && (
          <div className="p-3 rounded-md bg-warn-soft border border-[#ecd3a1] text-warn flex items-center justify-between gap-3">
            <div>
              <div className="text-[12px] font-medium">Read-only</div>
              <div className="text-[11px] text-warn/80">Fork this model to edit values.</div>
            </div>
            {onForkScene && (
              <button onClick={onForkScene} className="ds-btn ds-btn-sm shrink-0">
                Fork & edit
              </button>
            )}
          </div>
        )}

        {/* Live execution details for this node */}
        <div className="space-y-3 pb-4 border-b border-line">
          <div className="flex items-center justify-between gap-2">
            <div className="ds-eyebrow">Live execution</div>
            {latestExecution && <ExecutionStatusBadge status={latestExecution.status} />}
          </div>
          {latestExecution ? (
            <>
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
                <span>
                  Ran {executions.length} time{executions.length === 1 ? '' : 's'} · latest at
                  step {latestExecution.stepIndex + 1}
                </span>
                {executions.length > 1 && (
                  <span className="flex items-center gap-1">
                    {executions.slice(-5).map((execution) => (
                      <button
                        key={`${execution.stepIndex}-${execution.nodeId}`}
                        type="button"
                        onClick={() => onSelectStep?.(execution.stepIndex)}
                        title={`Jump to step ${execution.stepIndex + 1}`}
                        className={`w-5 h-5 rounded-full border font-mono text-[9.5px] transition-colors ${
                          execution === latestExecution
                            ? 'bg-accent border-accent text-white'
                            : 'bg-panel border-line text-muted hover:border-line-strong'
                        }`}
                      >
                        {execution.stepIndex + 1}
                      </button>
                    ))}
                  </span>
                )}
              </div>
              <ExecutionDetailsCard
                visit={latestExecution}
                stepLabel={`Step ${latestExecution.stepIndex + 1}`}
                hideNodeHeader
                onSelectStep={onSelectStep}
                onInspectStateBefore={onInspectStateBefore}
              />
            </>
          ) : (
            <p className="text-[11.5px] text-muted leading-relaxed">
              {stepRecords.length === 0
                ? 'No compiled steps yet.'
                : 'This node has not run up to the current step.'}{' '}
              Step or play the simulation to inspect its inputs, outputs, condition result, and
              errors.
            </p>
          )}
        </div>

        {/* Basic fields */}
        <div className="space-y-3">
          <div>
            <label className="ds-label">Title</label>
            <input
              type="text"
              value={node.title}
              onChange={(e) => handleChange({ title: e.target.value })}
              disabled={!canModify}
              className="ds-input"
            />
          </div>

          <div>
            <label className="ds-label">Description</label>
            <textarea
              rows={2}
              value={node.description || ''}
              onChange={(e) => handleChange({ description: e.target.value })}
              disabled={!canModify}
              className="ds-textarea"
            />
          </div>

          {swimlanes && swimlanes.length > 0 && (
            <div>
              <label className="ds-label">Swimlane</label>
              <select
                value={node.swimlaneId || ''}
                onChange={(e) => handleChange({ swimlaneId: e.target.value || undefined })}
                disabled={!canModify}
                className="ds-select"
              >
                <option value="">Unassigned (free canvas)</option>
                {swimlanes.map((lane) => (
                  <option key={lane.id} value={lane.id}>
                    {lane.name} ({lane.role})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* HTTP request */}
        {node.type === 'http_request' && (
          <HttpRequestPanel
            node={node}
            canModify={canModify}
            lastExecution={latestExecution}
            onChange={(next) => handleChange({ request: next } as any)}
          />
        )}

        {/* Start / End */}
        {node.type === 'start_end' && (
          <div className="space-y-3 pt-4 border-t border-line">
            <div className="ds-eyebrow">Terminator</div>
            <div>
              <label className="ds-label">Subtype</label>
              <select
                value={(node as any).subType || 'start'}
                onChange={(e) => handleChange({ subType: e.target.value as any } as any)}
                disabled={!canModify}
                className="ds-select"
              >
                <option value="start">Start (pre-conditions)</option>
                <option value="end">End (post-conditions)</option>
              </select>
            </div>
            <div>
              <label className="ds-label">Boundary constraint</label>
              <input
                type="text"
                placeholder="ready == true"
                value={(node as any).stateConstraint || ''}
                onChange={(e) => handleChange({ stateConstraint: e.target.value } as any)}
                disabled={!canModify}
                className="ds-input ds-input-mono"
              />
              <p className="text-[11px] text-muted mt-1 leading-snug">
                Label shown on the node. To enforce executable checks, use the Invariants tab.
              </p>
            </div>
          </div>
        )}

        {/* Process */}
        {isProcessNode &&
          renderOperationsBlock(
            'Operations',
            'Add operation',
            <>
              Add one or more calculations or state updates to run in sequence when this step
              executes (for example <code>subtotal = qty * price</code>, then{' '}
              <code>total = subtotal * (1 + taxRate)</code>, or{' '}
              <code>warehouse.stock = warehouse.stock - qty</code>).
            </>
          )}

        {/* Decision */}
        {(node.type === 'decision' || node.type === 'condition') && (
          <div className="space-y-3 pt-4 border-t border-line">
            <div className="ds-eyebrow">Branching</div>
            <div>
              <label className="ds-label">Rule type</label>
              <select
                value={(node as any).ruleType || 'percentage_split'}
                onChange={(e) => handleChange({ ruleType: e.target.value as any } as any)}
                disabled={!canModify}
                className="ds-select"
              >
                <option value="percentage_split">Percentage split (A / B)</option>
                <option value="threshold">Threshold check</option>
                <option value="binary_branch">Binary (true / false)</option>
                <option value="multi_way">Multi-way (edge conditions)</option>
              </select>
            </div>

            {((node as any).ruleType === 'binary_branch' ||
              (node as any).ruleType === 'threshold') &&
              (() => {
                const clauses: DecisionRuleClause[] = Array.isArray((node as any).conditions)
                  ? (node as any).conditions
                  : [];
                const updateClauses = (next: DecisionRuleClause[]) => {
                  const expr = buildDecisionExpression(next);
                  handleChange({
                    conditions: next,
                    conditionExpression: expr || undefined,
                  } as any);
                };
                const handleAddClause = () => {
                  const seed: DecisionRuleClause[] = [...clauses];
                  if (
                    seed.length === 0 &&
                    (node as any).ruleType === 'threshold' &&
                    (node as any).thresholdVariable
                  ) {
                    const rhs =
                      String((node as any).thresholdValueExpression || '').trim() ||
                      String((node as any).thresholdValue ?? 0);
                    seed.push({
                      id: `cond-${Date.now()}-1`,
                      left: String((node as any).thresholdVariable),
                      operator: ((node as any).thresholdOperator || '>=') as ConditionOperator,
                      right: rhs,
                    });
                  }
                  const newClause: DecisionRuleClause = {
                    id: `cond-${Date.now()}-${seed.length + 1}`,
                    left: availableVariables[seed.length % Math.max(1, availableVariables.length)]?.name || '',
                    operator: '>=',
                    right: '0',
                    combinator: seed.length > 0 ? 'AND' : undefined,
                  };
                  updateClauses([...seed, newClause]);
                };

                const previewExpr = buildDecisionExpression(clauses);
                const parenBalance = getDecisionParenBalance(clauses);

                return (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="ds-label !mb-0">Condition rules</label>
                      {canModify && (
                        <button
                          type="button"
                          onClick={handleAddClause}
                          className="ds-btn ds-btn-sm"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add condition</span>
                        </button>
                      )}
                    </div>

                    {clauses.length > 0 ? (
                      <div className="space-y-2">
                        {clauses.map((clause, idx) => (
                          <div key={clause.id} className="space-y-1.5">
                            {idx > 0 && (
                              <div className="flex items-center gap-2">
                                <div className="h-px flex-1 bg-line" />
                                <div className="inline-flex rounded border border-line overflow-hidden bg-panel">
                                  {(['AND', 'OR'] as const).map((comb) => {
                                    const active = (clause.combinator || 'AND') === comb;
                                    return (
                                      <button
                                        key={comb}
                                        type="button"
                                        disabled={!canModify}
                                        onClick={() => {
                                          const next = [...clauses];
                                          next[idx] = { ...next[idx], combinator: comb };
                                          updateClauses(next);
                                        }}
                                        className={`px-2 py-0.5 text-[10px] font-mono font-semibold transition-colors ${
                                          active
                                            ? 'bg-ink text-white'
                                            : 'text-muted hover:text-ink hover:bg-subtle'
                                        }`}
                                      >
                                        {comb}
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="h-px flex-1 bg-line" />
                              </div>
                            )}
                            <div className="rounded-md border border-line bg-subtle/60 p-2 space-y-1.5">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={!canModify}
                                  title="Add/cycle opening parenthesis (0 → 1 → 2 → 0)"
                                  onClick={() => {
                                    const next = [...clauses];
                                    const cur = Math.max(0, Number(clause.openParens ?? 0));
                                    next[idx] = {
                                      ...next[idx],
                                      openParens: cur >= 2 ? 0 : cur + 1,
                                    };
                                    updateClauses(next);
                                  }}
                                  className={`h-7 px-1.5 rounded border text-[11px] font-mono font-semibold shrink-0 transition-colors ${
                                    (clause.openParens ?? 0) > 0
                                      ? 'bg-ink text-white border-ink'
                                      : 'bg-panel text-muted border-line hover:text-ink hover:border-line-strong'
                                  }`}
                                >
                                  {(clause.openParens ?? 0) > 0
                                    ? '('.repeat(clause.openParens!)
                                    : '('}
                                </button>
                                <input
                                  type="text"
                                  placeholder="variable or store.field"
                                  value={clause.left}
                                  onChange={(e) => {
                                    const next = [...clauses];
                                    next[idx] = { ...next[idx], left: e.target.value };
                                    updateClauses(next);
                                  }}
                                  disabled={!canModify}
                                  className="ds-input ds-input-mono h-7 text-[11.5px] flex-1"
                                />
                                {canModify && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = clauses.filter((_, i) => i !== idx);
                                      if (next[0]?.combinator) {
                                        next[0] = { ...next[0], combinator: undefined };
                                      }
                                      updateClauses(next);
                                    }}
                                    title="Remove condition"
                                    className="ds-icon-btn w-7 h-7 shrink-0 hover:text-danger"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={clause.operator}
                                  onChange={(e) => {
                                    const next = [...clauses];
                                    next[idx] = {
                                      ...next[idx],
                                      operator: e.target.value as ConditionOperator,
                                    };
                                    updateClauses(next);
                                  }}
                                  disabled={!canModify}
                                  className="ds-select ds-input-mono h-7 text-[11.5px] w-[68px] shrink-0"
                                >
                                  <option value=">=">&ge;</option>
                                  <option value="<=">&le;</option>
                                  <option value=">">&gt;</option>
                                  <option value="<">&lt;</option>
                                  <option value="==">==</option>
                                  <option value="!=">!=</option>
                                </select>
                                <input
                                  type="text"
                                  placeholder='value, var, or "text"'
                                  value={clause.right}
                                  onChange={(e) => {
                                    const next = [...clauses];
                                    next[idx] = { ...next[idx], right: e.target.value };
                                    updateClauses(next);
                                  }}
                                  disabled={!canModify}
                                  className="ds-input ds-input-mono h-7 text-[11.5px] flex-1"
                                />
                                <button
                                  type="button"
                                  disabled={!canModify}
                                  title="Add/cycle closing parenthesis (0 → 1 → 2 → 0)"
                                  onClick={() => {
                                    const next = [...clauses];
                                    const cur = Math.max(0, Number(clause.closeParens ?? 0));
                                    next[idx] = {
                                      ...next[idx],
                                      closeParens: cur >= 2 ? 0 : cur + 1,
                                    };
                                    updateClauses(next);
                                  }}
                                  className={`h-7 px-1.5 rounded border text-[11px] font-mono font-semibold shrink-0 transition-colors ${
                                    (clause.closeParens ?? 0) > 0
                                      ? 'bg-ink text-white border-ink'
                                      : 'bg-panel text-muted border-line hover:text-ink hover:border-line-strong'
                                  }`}
                                >
                                  {(clause.closeParens ?? 0) > 0
                                    ? ')'.repeat(clause.closeParens!)
                                    : ')'}
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                        {previewExpr && (
                          <div
                            className={`rounded border px-2.5 py-1.5 font-mono text-[11px] break-words ${
                              parenBalance !== 0
                                ? 'border-[#f2c2be] bg-danger-soft text-danger'
                                : 'border-line bg-panel text-ink/90'
                            }`}
                          >
                            {previewExpr}
                          </div>
                        )}
                        {parenBalance !== 0 && (
                          <p className="text-[11px] text-danger leading-snug">
                            {parenBalance > 0
                              ? `Unbalanced parentheses: ${parenBalance} unclosed "(". Click ")" on a later rule to close it.`
                              : 'Unbalanced parentheses: extra ")" found before a matching "(". Click "(" on an earlier rule.'}
                          </p>
                        )}
                        {canModify && (
                          <button
                            type="button"
                            onClick={() =>
                              handleChange({
                                conditions: undefined,
                                conditionExpression: previewExpr || (node as any).conditionExpression,
                              } as any)
                            }
                            className="text-[11px] text-muted hover:text-ink underline underline-offset-2"
                          >
                            Edit as raw expression
                          </button>
                        )}
                      </div>
                    ) : (
                      <div>
                        <input
                          type="text"
                          placeholder="e.g. score >= 680 && ratio <= 0.4"
                          value={(node as any).conditionExpression || ''}
                          onChange={(e) =>
                            handleChange({ conditionExpression: e.target.value } as any)
                          }
                          disabled={!canModify}
                          className="ds-input ds-input-mono"
                        />
                        <p className="text-[11px] text-muted mt-1 leading-snug">
                          Click <strong>Add condition</strong> to combine multiple variables with{' '}
                          <code>AND</code> / <code>OR</code>, or write a custom expression using{' '}
                          <code>&amp;&amp;</code>, <code>||</code>, and parentheses.
                        </p>
                      </div>
                    )}

                    <VariableChips variables={availableVariables} />
                  </div>
                );
              })()}

            {(node as any).ruleType === 'multi_way' && (
              <div className="space-y-2">
                <p className="text-[11px] text-muted leading-snug">
                  The run takes the first outgoing edge whose condition is true. If none match, it
                  takes the default edge. Select an edge on the canvas to set its condition.
                </p>
                <VariableChips variables={availableVariables} />
              </div>
            )}

            {(node as any).ruleType === 'percentage_split' && (
              <div className="space-y-2">
                <div className="flex justify-between text-[11.5px] font-mono text-muted">
                  <span>A: {(node as any).splitPercentageA ?? 50}%</span>
                  <span>B: {(node as any).splitPercentageB ?? 50}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={(node as any).splitPercentageA ?? 50}
                  onChange={(e) => {
                    const valA = Number(e.target.value);
                    handleChange({
                      splitPercentageA: valA,
                      splitPercentageB: 100 - valA,
                    } as any);
                  }}
                  disabled={!canModify}
                  className="w-full accent-accent cursor-pointer"
                />
                <div>
                  <label className="ds-label">Branch A % formula (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. feePercent"
                    value={(node as any).splitPercentageAExpression || ''}
                    onChange={(e) =>
                      handleChange({
                        splitPercentageAExpression: e.target.value || undefined,
                      } as any)
                    }
                    disabled={!canModify}
                    className="ds-input ds-input-mono"
                  />
                </div>
                <VariableChips variables={availableVariables} />
                <p className="text-[11px] text-muted leading-snug">
                  Splits the incoming numeric flow value between branch A and branch B by percentage.
                </p>
              </div>
            )}

            {(node as any).ruleType === 'threshold' &&
              !(node as any).conditionExpression &&
              !((node as any).conditions?.length > 0) && (
              <div className="space-y-2">
                <div>
                  <label className="ds-label">Threshold variable</label>
                  <input
                    type="text"
                    placeholder="score or store.count"
                    value={(node as any).thresholdVariable || ''}
                    onChange={(e) => handleChange({ thresholdVariable: e.target.value } as any)}
                    disabled={!canModify}
                    className="ds-input ds-input-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="ds-label">Operator</label>
                    <select
                      value={(node as any).thresholdOperator || '>='}
                      onChange={(e) =>
                        handleChange({ thresholdOperator: e.target.value } as any)
                      }
                      disabled={!canModify}
                      className="ds-select"
                    >
                      <option value=">=">≥</option>
                      <option value="<=">≤</option>
                      <option value=">">&gt;</option>
                      <option value="<">&lt;</option>
                      <option value="==">=</option>
                    </select>
                  </div>
                  <div>
                    <label className="ds-label">Value</label>
                    <input
                      type="number"
                      value={(node as any).thresholdValue ?? 0}
                      onChange={(e) => handleChange({ thresholdValue: Number(e.target.value) } as any)}
                      disabled={!canModify}
                      className="ds-input ds-input-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="ds-label">Or compare to variable / formula</label>
                  <input
                    type="text"
                    placeholder="e.g. budgetLimit"
                    value={(node as any).thresholdValueExpression || ''}
                    onChange={(e) =>
                      handleChange({
                        thresholdValueExpression: e.target.value || undefined,
                      } as any)
                    }
                    disabled={!canModify}
                    className="ds-input ds-input-mono"
                  />
                </div>
                <VariableChips variables={availableVariables} />
              </div>
            )}
          </div>
        )}

        {/* Loop */}
        {node.type === 'loop' && (
          <div className="space-y-3 pt-4 border-t border-line">
            <div className="ds-eyebrow">Loop</div>
            <div>
              <label className="ds-label">Loop variable</label>
              <input
                type="text"
                value={(node as any).loopVariable || 'iteration'}
                onChange={(e) => handleChange({ loopVariable: e.target.value } as any)}
                disabled={!canModify}
                className="ds-input ds-input-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="ds-label">Max iterations</label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={(node as any).maxIterations ?? 3}
                  onChange={(e) =>
                    handleChange({
                      maxIterations: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                    } as any)
                  }
                  disabled={!canModify}
                  className="ds-input ds-input-mono"
                />
              </div>
              <div>
                <label className="ds-label">Exit condition</label>
                <input
                  type="text"
                  placeholder="iteration >= 3"
                  value={(node as any).loopCondition || ''}
                  onChange={(e) => handleChange({ loopCondition: e.target.value } as any)}
                  disabled={!canModify}
                  className="ds-input ds-input-mono"
                />
              </div>
            </div>
            <div>
              <label className="ds-label">Max iterations formula (optional)</label>
              <input
                type="text"
                placeholder="e.g. retryCount"
                value={(node as any).maxIterationsExpression || ''}
                onChange={(e) =>
                  handleChange({
                    maxIterationsExpression: e.target.value || undefined,
                  } as any)
                }
                disabled={!canModify}
                className="ds-input ds-input-mono"
              />
            </div>
            <VariableChips variables={availableVariables} />
            <p className="text-[11px] text-muted leading-snug">
              The loop stops when this condition is true or when max iterations is reached. The
              continue edge leaves the first port, the exit edge leaves the second port. In
              expressions, use the loop variable name or <code>iteration</code> for the current
              count. Keep max iterations positive; the formula sets the dynamic limit and this
              value remains the safety fallback.
            </p>
          </div>
        )}

        {/* Fork / Join */}
        {node.type === 'fork_join' && (
          <div className="space-y-3 pt-4 border-t border-line">
            <div className="ds-eyebrow">Parallel branches</div>
            <div>
              <label className="ds-label">Kind</label>
              <select
                value={(node as any).subType || 'fork'}
                onChange={(e) => handleChange({ subType: e.target.value } as any)}
                disabled={!canModify}
                className="ds-select"
              >
                <option value="fork">Fork (send a copy on each outgoing edge)</option>
                <option value="join">Join (wait for all incoming branches)</option>
              </select>
            </div>
            <div>
              <label className="ds-label">Threads</label>
              <input
                type="number"
                min={2}
                value={(node as any).threadsCount ?? 2}
                onChange={(e) =>
                  handleChange({ threadsCount: Math.max(2, Number(e.target.value) || 2) } as any)
                }
                disabled={!canModify}
                className="ds-input ds-input-mono"
              />
            </div>
            <p className="text-[11px] text-muted leading-snug">
              A fork sends the same data on every outgoing edge. A join waits until a token arrives
              on all incoming edges, adds the amounts, then continues once on its outgoing edge.
            </p>
          </div>
        )}

        {/* I/O */}
        {node.type === 'input_output' && (
          <div className="space-y-3 pt-4 border-t border-line">
            <div className="ds-eyebrow">Input / Output</div>
            <div>
              <label className="ds-label">Direction</label>
              <select
                value={(node as any).ioType || 'input'}
                onChange={(e) => handleChange({ ioType: e.target.value as any } as any)}
                disabled={!canModify}
                className="ds-select"
              >
                <option value="input">External input (user, sensor, API)</option>
                <option value="output">Output artifact (receipt, report)</option>
              </select>
            </div>
            {(node as any).ioType === 'output' && (
              <>
                <div>
                  <label className="ds-label">Output template (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Result for {{name}}: {{total}}"
                    value={(node as any).outputTemplate || ''}
                    onChange={(e) =>
                      handleChange({
                        outputTemplate: e.target.value || undefined,
                      } as any)
                    }
                    disabled={!canModify}
                    className="ds-input ds-input-mono"
                  />
                  <p className="text-[11px] text-muted mt-1 leading-snug">
                    Use <code>{'{{varName}}'}</code> or <code>{'{{store-id.field}}'}</code> to render live values in the trace.
                  </p>
                </div>
                <VariableChips variables={availableVariables} />
              </>
            )}

            {/* Variable declarations on Input nodes */}
            {(node as any).ioType !== 'output' && (() => {
              const declared = ((node as any).declaredVariables || []) as VariableDeclaration[];
              const setDeclared = (next: VariableDeclaration[]) =>
                handleChange({ declaredVariables: next } as any);
              const defaultValueFor = (type: VariableType) =>
                type === 'number'
                  ? 0
                  : type === 'boolean'
                  ? false
                  : type === 'object'
                  ? {}
                  : type === 'list'
                  ? []
                  : '';

              return (
                <div className="space-y-2.5 pt-3 border-t border-line">
                  <div className="flex items-center justify-between gap-2">
                    <div className="ds-eyebrow">Declare variables</div>
                    {canModify && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeclared([
                            ...declared,
                            {
                              id: `var-${Date.now()}-${declared.length}`,
                              name: '',
                              type: 'number',
                              initialValue: 0,
                            },
                          ])
                        }
                        className="ds-btn ds-btn-sm"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add variable</span>
                      </button>
                    )}
                  </div>

                  {declared.length === 0 ? (
                    <p className="text-[11px] text-muted leading-snug">
                      Declare inputs here (like <code>orderAmount</code>, <code>taxRate</code>, or{' '}
                      <code>tier</code>) and access them in any condition, formula, update, or assertion.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {declared.map((v, idx) => (
                        <div
                          key={v.id || idx}
                          className="space-y-1.5 rounded-md border border-line bg-subtle/60 p-2.5"
                        >
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="varName"
                              value={v.name}
                              onChange={(e) => {
                                const next = [...declared];
                                next[idx] = { ...next[idx], name: e.target.value };
                                setDeclared(next);
                              }}
                              disabled={!canModify}
                              className="ds-input ds-input-mono flex-1 min-w-0 h-8"
                            />
                            <select
                              value={v.type}
                              onChange={(e) => {
                                const nextType = e.target.value as VariableType;
                                const next = [...declared];
                                next[idx] = {
                                  ...next[idx],
                                  type: nextType,
                                  initialValue: defaultValueFor(nextType),
                                };
                                setDeclared(next);
                              }}
                              disabled={!canModify}
                              className="ds-select w-[82px] shrink-0 h-8 text-[11.5px]"
                            >
                              <option value="number">num</option>
                              <option value="string">text</option>
                              <option value="boolean">bool</option>
                              <option value="object">json</option>
                              <option value="list">list</option>
                            </select>
                            {canModify && (
                              <button
                                type="button"
                                aria-label="Remove variable"
                                onClick={() => setDeclared(declared.filter((_, i) => i !== idx))}
                                className="ds-icon-btn w-7 h-7 shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 gap-1.5">
                            {v.type === 'object' || v.type === 'list' ? (
                              <JsonFieldInput
                                value={v.initialValue}
                                rows={4}
                                disabled={!canModify}
                                onChange={(parsed) => {
                                  const next = [...declared];
                                  next[idx] = { ...next[idx], initialValue: parsed as any };
                                  setDeclared(next);
                                }}
                              />
                            ) : v.type === 'boolean' ? (
                              <select
                                value={v.initialValue ? 'true' : 'false'}
                                onChange={(e) => {
                                  const next = [...declared];
                                  next[idx] = {
                                    ...next[idx],
                                    initialValue: e.target.value === 'true',
                                  };
                                  setDeclared(next);
                                }}
                                disabled={!canModify}
                                className="ds-select h-8 ds-input-mono"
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
                                  const next = [...declared];
                                  next[idx] = {
                                    ...next[idx],
                                    initialValue:
                                      v.type === 'number'
                                        ? e.target.value === ''
                                          ? 0
                                          : Number(e.target.value)
                                        : e.target.value,
                                  };
                                  setDeclared(next);
                                }}
                                disabled={!canModify}
                                className="ds-input ds-input-mono h-8"
                              />
                            )}

                            <input
                              type="text"
                              placeholder="Optional formula (e.g. price * qty)"
                              value={v.expression || ''}
                              onChange={(e) => {
                                const next = [...declared];
                                next[idx] = {
                                  ...next[idx],
                                  expression: e.target.value || undefined,
                                };
                                setDeclared(next);
                              }}
                              disabled={!canModify}
                              className="ds-input ds-input-mono h-8 text-[11.5px]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* Data store */}
        {(node.type === 'data_store' || node.type === 'entity') && (() => {
          const stateObj: Record<string, any> = (node as any).state || {};
          const entries = Object.entries(stateObj).filter(([, val]) => {
            if (val === null || val === undefined) return true;
            return ['number', 'string', 'boolean', 'object'].includes(typeof val);
          });
          const getKind = (val: any): StateFieldKind =>
            val !== null && typeof val === 'object'
              ? 'json'
              : typeof val === 'number'
                ? 'number'
                : typeof val === 'boolean'
                  ? 'boolean'
                  : 'string';
          const defaultFor = (kind: StateFieldKind): unknown =>
            kind === 'number' ? 0 : kind === 'boolean' ? false : kind === 'json' ? {} : '';
          const setStateObj = (next: Record<string, any>) => handleChange({ state: next } as any);

          return (
            <div className="space-y-3 pt-4 border-t border-line">
              <div className="flex items-center justify-between gap-2">
                <div className="ds-eyebrow">Initial state fields</div>
                {canModify && (
                  <button
                    type="button"
                    onClick={() => {
                      let i = entries.length + 1;
                      let key = `field${i}`;
                      while (Object.prototype.hasOwnProperty.call(stateObj, key)) {
                        i++;
                        key = `field${i}`;
                      }
                      setStateObj({ ...stateObj, [key]: 0 });
                    }}
                    className="ds-btn ds-btn-sm"
                  >
                    Add field
                  </button>
                )}
              </div>

              {entries.length === 0 ? (
                <p className="text-[11px] text-muted leading-snug">
                  No initial fields yet. Add any custom field (e.g. <code>count</code>,{' '}
                  <code>status</code>, <code>capacity</code>) or populate fields via{' '}
                  <strong>Variable &amp; state updates</strong> below.
                </p>
              ) : (
                <div className="space-y-2">
                  {entries.map(([key, val]) => {
                    const kind = getKind(val);
                    return (
                      <div
                        key={key}
                        className="space-y-1.5 rounded-md border border-line bg-subtle/60 p-2"
                      >
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            defaultValue={key}
                            key={`key-${node.id}-${key}`}
                            onBlur={(e) => {
                              const nextKey = e.target.value.trim();
                              if (!nextKey || nextKey === key) return;
                              const next: Record<string, any> = {};
                              Object.entries(stateObj).forEach(([k, v]) => {
                                next[k === key ? nextKey : k] = v;
                              });
                              setStateObj(next);
                            }}
                            disabled={!canModify}
                            placeholder="fieldName"
                            className="ds-input ds-input-mono h-7 text-[11.5px] flex-1"
                          />
                          <select
                            value={kind}
                            onChange={(e) => {
                              const nextKind = e.target.value as StateFieldKind;
                              setStateObj({ ...stateObj, [key]: defaultFor(nextKind) });
                            }}
                            disabled={!canModify}
                            className="ds-select ds-input-mono h-7 text-[11px] w-[72px] shrink-0"
                          >
                            <option value="number">num</option>
                            <option value="string">text</option>
                            <option value="boolean">bool</option>
                            <option value="json">json</option>
                          </select>
                          {canModify && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = { ...stateObj };
                                delete next[key];
                                setStateObj(next);
                              }}
                              title="Remove field"
                              className="ds-icon-btn w-7 h-7 shrink-0 hover:text-danger"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        {kind === 'json' ? (
                          <JsonFieldInput
                            value={val}
                            disabled={!canModify}
                            onChange={(parsed) => setStateObj({ ...stateObj, [key]: parsed })}
                          />
                        ) : kind === 'boolean' ? (
                          <select
                            value={String(Boolean(val))}
                            onChange={(e) =>
                              setStateObj({ ...stateObj, [key]: e.target.value === 'true' })
                            }
                            disabled={!canModify}
                            className="ds-select ds-input-mono h-7 text-[11.5px]"
                          >
                            <option value="true">true</option>
                            <option value="false">false</option>
                          </select>
                        ) : (
                          <input
                            type={kind === 'number' ? 'number' : 'text'}
                            value={val ?? ''}
                            onChange={(e) =>
                              setStateObj({
                                ...stateObj,
                                [key]:
                                  kind === 'number'
                                    ? e.target.value === ''
                                      ? 0
                                      : Number(e.target.value)
                                    : e.target.value,
                              })
                            }
                            disabled={!canModify}
                            placeholder={kind === 'number' ? '0' : 'value'}
                            className="ds-input ds-input-mono h-7 text-[11.5px]"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="text-[11px] text-muted leading-snug">
                Reference fields anywhere as <code>{node.id}.fieldName</code> or update them below
                via <strong>Variable &amp; state updates</strong>.
              </p>
            </div>
          );
        })()}

        {/* State updates for non-process, non-actor nodes */}
        {node.type !== 'actor' &&
          !isProcessNode &&
          renderOperationsBlock(
            'Variable & state updates',
            'Add update',
            <>
              Update a variable (e.g. <code>tax</code> or <code>vars.tax</code>) or a data store
              field (e.g. <code>store.count</code>) when this node runs.
            </>
          )}

        {/* Delete */}
        <div className="pt-4 border-t border-line flex justify-end">
          <button
            onClick={() => onDeleteNode(node.id)}
            className="ds-btn ds-btn-ghost ds-btn-sm text-danger hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete node</span>
          </button>
        </div>
      </div>
    </div>
  );
};
