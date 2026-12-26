import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Plus, X } from 'lucide-react';
import { Scene, StateBoundaries, ValidationIssue, VariableValue } from '../../types/flow';
import { evaluateExpression, truthy } from '../../engine/expression';
import { AvailableVariableInfo, VariableChips } from './VariableChips';

interface InvariantsPanelProps {
  scene: Scene;
  liveEntitiesState: Record<string, Record<string, any>>;
  liveVariables?: Record<string, VariableValue>;
  availableVariables?: AvailableVariableInfo[];
  currentStepIndex: number;
  totalSteps: number;
  validationIssues?: ValidationIssue[];
  canModify?: boolean;
  onUpdateInvariants?: (next: NonNullable<Scene['invariants']>) => void;
  onUpdateStateBoundaries?: (next: StateBoundaries) => void;
  onSelectNode?: (id: string | null) => void;
}

const DEFAULT_BOUNDARIES: StateBoundaries = {
  preConditions: ['Entry state initialized', 'Valid input parameters'],
  postConditions: ['Terminal state reached', 'Invariants hold'],
};

function evaluateConditionText(
  text: string,
  state: Record<string, Record<string, any>>,
  vars: Record<string, VariableValue>
): { mode: 'expr'; ok: boolean; error?: string } | { mode: 'text' } {
  const expr = (text || '').trim();
  if (!expr) return { mode: 'text' };

  if (/^all\s+balances\s*>=\s*0$/i.test(expr)) {
    const ok = Object.values(state).every((s) => Number(s?.balance ?? 0) >= 0);
    return { mode: 'expr', ok };
  }

  // Only treat strings that look like expressions (operators, comparisons, dotted paths, or known names)
  // as evaluable expressions so plain-English descriptions aren't flagged red.
  const looksLikeExpr =
    /[=<>!+\-*/%&|()]/.test(expr) ||
    /\./.test(expr) ||
    Object.prototype.hasOwnProperty.call(vars, expr);

  if (!looksLikeExpr) return { mode: 'text' };

  const result = evaluateExpression(expr, { state, vars });
  if (result.ok) {
    return { mode: 'expr', ok: truthy(result.value) };
  }
  return { mode: 'text' };
}

export const InvariantsPanel: React.FC<InvariantsPanelProps> = ({
  scene,
  liveEntitiesState,
  liveVariables = {},
  availableVariables = [],
  currentStepIndex,
  totalSteps,
  validationIssues = [],
  canModify = false,
  onUpdateInvariants,
  onUpdateStateBoundaries,
  onSelectNode,
}) => {
  const boundaries = scene.stateBoundaries || DEFAULT_BOUNDARIES;
  const invariants = scene.invariants || [];
  const isAtStart = currentStepIndex === 0;
  const isAtEnd = currentStepIndex >= totalSteps - 1 && totalSteps > 0;

  const updatePreConditions = (nextPre: string[]) => {
    onUpdateStateBoundaries?.({ ...boundaries, preConditions: nextPre });
  };

  const updatePostConditions = (nextPost: string[]) => {
    onUpdateStateBoundaries?.({ ...boundaries, postConditions: nextPost });
  };

  const evaluateInvariant = (inv: { id: string; evaluate: string }) => {
    const expr = (inv.evaluate || '').trim();
    if (!expr) return { status: 'pass' as const, error: undefined as string | undefined };
    if (/^all\s+balances\s*>=\s*0$/i.test(expr)) {
      const ok = Object.values(liveEntitiesState).every(
        (state) => Number(state?.balance ?? 0) >= 0
      );
      return { status: ok ? ('pass' as const) : ('fail' as const), error: undefined };
    }
    const result = evaluateExpression(expr, {
      state: liveEntitiesState,
      vars: liveVariables,
    });
    if (result.ok) {
      return {
        status: truthy(result.value) ? ('pass' as const) : ('fail' as const),
        error: undefined,
      };
    }
    return { status: 'error' as const, error: result.error };
  };

  const allInvariantsPassing = invariants.every((inv) => evaluateInvariant(inv).status === 'pass');

  const evaluateBoundaryItem = (text: string, isPost: boolean) => {
    const check = evaluateConditionText(text, liveEntitiesState, liveVariables);
    if (check.mode === 'expr') {
      if (isPost && !isAtEnd) return 'pending' as const;
      return check.ok ? ('pass' as const) : ('fail' as const);
    }
    if (isPost) {
      return isAtEnd && allInvariantsPassing ? ('pass' as const) : ('pending' as const);
    }
    return isAtStart || totalSteps > 0 ? ('text' as const) : ('pending' as const);
  };

  const passedCount = invariants.filter((inv) => evaluateInvariant(inv).status === 'pass').length;
  const failedCount = invariants.length - passedCount;

  return (
    <div className="divide-y divide-line">
      {/* Model checks */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="ds-eyebrow">Model checks</div>
          <span className="ds-badge">
            {validationIssues.length === 0
              ? 'OK'
              : `${validationIssues.length} warning${validationIssues.length === 1 ? '' : 's'}`}
          </span>
        </div>
        {validationIssues.length === 0 ? (
          <div className="flex items-start gap-2 text-[12px] text-ink/85">
            <CheckCircle2 className="w-3.5 h-3.5 text-ok shrink-0 mt-px" />
            <span>No structural problems found.</span>
          </div>
        ) : (
          <ul className="space-y-2">
            {validationIssues.map((issue) => (
              <li key={issue.id}>
                <button
                  type="button"
                  onClick={() => issue.nodeId && onSelectNode?.(issue.nodeId)}
                  className="w-full text-left p-2.5 rounded-md border border-[#ecd3a1] bg-warn-soft text-[12px] text-warn flex items-start gap-2"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span className="leading-snug">{issue.message}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* State boundaries */}
      <div className="p-4 space-y-3">
        <div className="ds-eyebrow">State boundaries</div>

        {/* Pre-conditions */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11.5px] font-medium text-muted">Entry pre-conditions</div>
            {canModify && onUpdateStateBoundaries && (
              <button
                type="button"
                onClick={() => updatePreConditions([...boundaries.preConditions, ''])}
                className="ds-btn ds-btn-sm h-6 px-2 text-[11px]"
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>
            )}
          </div>
          <ul className="space-y-1.5">
            {boundaries.preConditions.map((pc, i) => {
              const status = evaluateBoundaryItem(pc, false);
              return (
                <li key={i} className="flex items-center gap-1.5 text-[12px]">
                  {status === 'pass' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-ok shrink-0" />
                  ) : status === 'fail' ? (
                    <AlertCircle className="w-3.5 h-3.5 text-danger shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-faint shrink-0" />
                  )}
                  {canModify && onUpdateStateBoundaries ? (
                    <>
                      <input
                        type="text"
                        value={pc}
                        placeholder="e.g. amount > 0"
                        onChange={(e) => {
                          const next = [...boundaries.preConditions];
                          next[i] = e.target.value;
                          updatePreConditions(next);
                        }}
                        className="ds-input h-7 text-[11.5px] flex-1 min-w-0 font-mono"
                      />
                      <button
                        type="button"
                        aria-label="Remove pre-condition"
                        onClick={() =>
                          updatePreConditions(boundaries.preConditions.filter((_, idx) => idx !== i))
                        }
                        className="ds-icon-btn w-6 h-6 shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <span className={status === 'fail' ? 'text-danger' : 'text-ink/85'}>{pc}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Post-conditions */}
        <div className="pt-3 border-t border-line space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="text-[11.5px] font-medium text-muted">Exit post-conditions</div>
              {(() => {
                const postStatuses = boundaries.postConditions.map((p) => evaluateBoundaryItem(p, true));
                const anyFail = postStatuses.includes('fail');
                const allPass = postStatuses.length > 0 && postStatuses.every((s) => s === 'pass');
                return (
                  <span
                    className={`ds-badge ${
                      anyFail ? 'ds-badge-danger' : allPass ? 'ds-badge-ok' : ''
                    }`}
                  >
                    {anyFail ? 'Failed' : allPass ? 'Verified' : 'Pending'}
                  </span>
                );
              })()}
            </div>
            {canModify && onUpdateStateBoundaries && (
              <button
                type="button"
                onClick={() => updatePostConditions([...boundaries.postConditions, ''])}
                className="ds-btn ds-btn-sm h-6 px-2 text-[11px]"
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>
            )}
          </div>
          <ul className="space-y-1.5">
            {boundaries.postConditions.map((post, i) => {
              const status = evaluateBoundaryItem(post, true);
              return (
                <li key={i} className="flex items-center gap-1.5 text-[12px]">
                  {status === 'pass' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-ok shrink-0" />
                  ) : status === 'fail' ? (
                    <AlertCircle className="w-3.5 h-3.5 text-danger shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-faint shrink-0" />
                  )}
                  {canModify && onUpdateStateBoundaries ? (
                    <>
                      <input
                        type="text"
                        value={post}
                        placeholder="e.g. store-fund.balance == 0"
                        onChange={(e) => {
                          const next = [...boundaries.postConditions];
                          next[i] = e.target.value;
                          updatePostConditions(next);
                        }}
                        className="ds-input h-7 text-[11.5px] flex-1 min-w-0 font-mono"
                      />
                      <button
                        type="button"
                        aria-label="Remove post-condition"
                        onClick={() =>
                          updatePostConditions(boundaries.postConditions.filter((_, idx) => idx !== i))
                        }
                        className="ds-icon-btn w-6 h-6 shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <span className={status === 'fail' ? 'text-danger' : 'text-ink/85'}>{post}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <p className="text-[11px] text-muted leading-snug">
          Write conditions as expressions (e.g. <code>store-fund.balance == 0</code>) to verify them live, or as plain text notes.
        </p>
      </div>

      {/* Invariants */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="ds-eyebrow">Invariant checks</div>
            {invariants.length > 0 && (
              <span className={`ds-badge ${failedCount > 0 ? 'ds-badge-danger' : 'ds-badge-ok'}`}>
                {failedCount > 0 ? `${failedCount} failing` : `${passedCount}/${invariants.length} OK`}
              </span>
            )}
          </div>
          {canModify && onUpdateInvariants && (
            <button
              type="button"
              onClick={() =>
                onUpdateInvariants([
                  ...invariants,
                  {
                    id: `inv-${Date.now()}-${invariants.length}`,
                    description: 'Balance never goes negative',
                    evaluate: 'all balances >= 0',
                  },
                ])
              }
              className="ds-btn ds-btn-sm"
            >
              <Plus className="w-3 h-3" />
              <span>Add</span>
            </button>
          )}
        </div>

        {invariants.length === 0 ? (
          <p className="text-[11.5px] text-muted leading-snug">
            No invariants defined yet. Add a rule (e.g. <code>all balances &gt;= 0</code> or{' '}
            <code>total &lt;= budgetLimit</code>) to verify it at every step.
          </p>
        ) : (
          <div className="space-y-2">
            {invariants.map((inv, idx) => {
              const check = evaluateInvariant(inv);
              const isValid = check.status === 'pass';
              const isError = check.status === 'error';
              return (
                <div
                  key={inv.id || idx}
                  className={`p-3 rounded-md border text-[12px] space-y-1.5 ${
                    isValid
                      ? 'bg-panel border-line'
                      : isError
                      ? 'bg-warn-soft border-[#ecd3a1]'
                      : 'bg-danger-soft border-[#f2c2be]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {isValid ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-ok shrink-0 mt-1" />
                    ) : isError ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-warn shrink-0 mt-1" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-danger shrink-0 mt-1" />
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      {canModify && onUpdateInvariants ? (
                        <>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="What should always hold?"
                              value={inv.description}
                              onChange={(e) => {
                                const next = [...invariants];
                                next[idx] = { ...next[idx], description: e.target.value };
                                onUpdateInvariants(next);
                              }}
                              className="ds-input h-7 text-[12px] flex-1 min-w-0"
                            />
                            <button
                              type="button"
                              aria-label="Remove invariant"
                              onClick={() =>
                                onUpdateInvariants(invariants.filter((_, i) => i !== idx))
                              }
                              className="ds-icon-btn w-6 h-6 shrink-0"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                          <input
                            type="text"
                            placeholder="store-fund.balance >= 0"
                            value={inv.evaluate}
                            onChange={(e) => {
                              const next = [...invariants];
                              next[idx] = { ...next[idx], evaluate: e.target.value };
                              onUpdateInvariants(next);
                            }}
                            className="ds-input ds-input-mono h-7 text-[11px]"
                          />
                        </>
                      ) : (
                        <>
                          <p className="text-[12px] text-ink leading-snug">{inv.description}</p>
                          <p className="text-[10.5px] font-mono text-muted mt-1 break-words">
                            {inv.evaluate}
                          </p>
                        </>
                      )}
                      {isError && check.error && (
                        <p className="text-[10.5px] text-warn leading-snug">{check.error}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <VariableChips variables={availableVariables} />
      </div>
    </div>
  );
};
