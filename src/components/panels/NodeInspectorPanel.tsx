import React from 'react';
import { Trash2, X } from 'lucide-react';
import { FlowNode, SimulationStepRecord, Swimlane } from '../../types/flow';
import { getNodeExecutions } from '../../engine/executionAnalysis';
import { ExecutionDetailsCard, ExecutionStatusBadge } from './ExecutionDetailsCard';

interface NodeInspectorPanelProps {
  node: FlowNode;
  swimlanes?: Swimlane[];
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
                placeholder="KYC Verified == true"
                value={(node as any).stateConstraint || ''}
                onChange={(e) => handleChange({ stateConstraint: e.target.value } as any)}
                disabled={!canModify}
                className="ds-input ds-input-mono"
              />
            </div>
          </div>
        )}

        {/* Process */}
        {(node.type === 'process' || node.type === 'action') && (
          <div className="space-y-3 pt-4 border-t border-line">
            <div className="ds-eyebrow">Payload</div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="ds-label">Value amount</label>
                <input
                  type="number"
                  placeholder="Keep incoming"
                  value={(node as any).valueAmount ?? ''}
                  onChange={(e) =>
                    handleChange({
                      valueAmount:
                        e.target.value === '' ? undefined : Number(e.target.value),
                    } as any)
                  }
                  disabled={!canModify}
                  className="ds-input ds-input-mono"
                />
              </div>
              <div>
                <label className="ds-label">Unit</label>
                <input
                  type="text"
                  placeholder="$, credits, units"
                  value={node.unit || (node as any).currency || ''}
                  onChange={(e) =>
                    handleChange({
                      unit: e.target.value,
                      currency: e.target.value.startsWith('$') ? '$' : '',
                    } as any)
                  }
                  disabled={!canModify}
                  className="ds-input ds-input-mono"
                />
              </div>
            </div>
            <p className="text-[11px] text-muted leading-snug">
              Leave value amount empty to keep the amount that arrives. Set a number to replace it.
            </p>
          </div>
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
              (node as any).ruleType === 'threshold') && (
              <div>
                <label className="ds-label">Condition</label>
                <input
                  type="text"
                  placeholder="store-fund.balance >= 500"
                  value={(node as any).conditionExpression || ''}
                  onChange={(e) => handleChange({ conditionExpression: e.target.value } as any)}
                  disabled={!canModify}
                  className="ds-input ds-input-mono"
                />
                <p className="text-[11px] text-muted mt-1 leading-snug">
                  Branch A runs when this is true, branch B when it is false. Use{' '}
                  <code>token.amount</code>, <code>iteration</code>, or{' '}
                  <code>store-id.balance</code>.
                </p>
              </div>
            )}

            {(node as any).ruleType === 'multi_way' && (
              <p className="text-[11px] text-muted leading-snug">
                The run takes the first outgoing edge whose condition is true. If none match, it
                takes the default edge. Select an edge on the canvas to set its condition.
              </p>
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
              </div>
            )}

            {(node as any).ruleType === 'threshold' && !(node as any).conditionExpression && (
              <div className="space-y-2">
                <div>
                  <label className="ds-label">Threshold variable</label>
                  <input
                    type="text"
                    placeholder="token.amount or store-fund.balance"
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
                  value={(node as any).maxIterations ?? 3}
                  onChange={(e) => handleChange({ maxIterations: Number(e.target.value) } as any)}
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
            <p className="text-[11px] text-muted leading-snug">
              The loop stops when this condition is true or when max iterations is reached. The
              continue edge leaves the first port, the exit edge leaves the second port. In
              expressions, use the loop variable name or <code>iteration</code> for the current
              count.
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
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="ds-label">Value amount</label>
                <input
                  type="number"
                  placeholder="Keep incoming"
                  value={(node as any).valueAmount ?? ''}
                  onChange={(e) =>
                    handleChange({
                      valueAmount:
                        e.target.value === '' ? undefined : Number(e.target.value),
                    } as any)
                  }
                  disabled={!canModify}
                  className="ds-input ds-input-mono"
                />
              </div>
              <div>
                <label className="ds-label">Unit</label>
                <input
                  type="text"
                  placeholder="$, credits, units"
                  value={node.unit || (node as any).currency || ''}
                  onChange={(e) => handleChange({ unit: e.target.value, currency: '' } as any)}
                  disabled={!canModify}
                  className="ds-input ds-input-mono"
                />
              </div>
            </div>
            <p className="text-[11px] text-muted leading-snug">
              Set a value amount to start data in the flow. Leave it empty to keep the incoming amount.
            </p>
          </div>
        )}

        {/* Data store */}
        {(node.type === 'data_store' || node.type === 'entity') && (
          <div className="space-y-3 pt-4 border-t border-line">
            <div className="ds-eyebrow">State</div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="ds-label">Starting balance</label>
                <input
                  type="number"
                  value={(node as any).state?.balance ?? 0}
                  onChange={(e) =>
                    handleChange({
                      state: { ...(node as any).state, balance: Number(e.target.value) },
                    } as any)
                  }
                  disabled={!canModify}
                  className="ds-input ds-input-mono"
                />
              </div>
              <div>
                <label className="ds-label">Goal</label>
                <input
                  type="number"
                  value={(node as any).state?.goal ?? ''}
                  placeholder="optional"
                  onChange={(e) =>
                    handleChange({
                      state: {
                        ...(node as any).state,
                        goal: e.target.value ? Number(e.target.value) : undefined,
                      },
                    } as any)
                  }
                  disabled={!canModify}
                  className="ds-input ds-input-mono"
                />
              </div>
            </div>
          </div>
        )}

        {/* State updates */}
        {node.type !== 'actor' && (
          <div className="space-y-3 pt-4 border-t border-line">
            <div className="flex items-center justify-between gap-2">
              <div className="ds-eyebrow">State updates</div>
              {canModify && (
                <button
                  onClick={() => updateAssignments([...assignments, { target: '', expression: '' }])}
                  className="ds-btn ds-btn-sm"
                >
                  Add update
                </button>
              )}
            </div>

            {assignments.length === 0 && (
              <p className="text-[11px] text-muted leading-snug">
                Optional. Change a data store field when this node runs. Example target{' '}
                <code>store-fund.balance</code> with expression <code>balance + token.amount</code>.
                The <code>token.amount</code> is the value carried by the incoming edge.
              </p>
            )}

            {(node.type === 'data_store' || node.type === 'entity') && assignments.length > 0 && (
              <p className="text-[11px] text-muted leading-snug">
                This store has state updates, so the incoming token amount is not added to{' '}
                <code>balance</code> automatically. Add <code>+ token.amount</code> yourself if you need
                it.
              </p>
            )}

            {assignments.map((assignment, index) => (
              <div key={index} className="space-y-1.5 rounded-md border border-line bg-subtle/60 p-2.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="store-fund.balance"
                    value={assignment.target}
                    onChange={(e) => {
                      const next = [...assignments];
                      next[index] = { ...next[index], target: e.target.value };
                      updateAssignments(next);
                    }}
                    disabled={!canModify}
                    className="ds-input ds-input-mono flex-1 min-w-0"
                  />
                  {canModify && (
                    <button
                      aria-label="Remove state update"
                      onClick={() => updateAssignments(assignments.filter((_, i) => i !== index))}
                      className="ds-icon-btn w-7 h-7 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="balance + token.amount"
                  value={assignment.expression}
                  onChange={(e) => {
                    const next = [...assignments];
                    next[index] = { ...next[index], expression: e.target.value };
                    updateAssignments(next);
                  }}
                  disabled={!canModify}
                  className="ds-input ds-input-mono"
                />
              </div>
            ))}
          </div>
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
