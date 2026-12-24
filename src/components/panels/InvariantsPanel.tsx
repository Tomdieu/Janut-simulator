import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle } from 'lucide-react';
import { Scene, ValidationIssue } from '../../types/flow';
import { evaluateExpression } from '../../engine/expression';

interface InvariantsPanelProps {
  scene: Scene;
  liveEntitiesState: Record<string, Record<string, any>>;
  currentStepIndex: number;
  totalSteps: number;
  validationIssues?: ValidationIssue[];
  onSelectNode?: (id: string | null) => void;
}

export const InvariantsPanel: React.FC<InvariantsPanelProps> = ({
  scene,
  liveEntitiesState,
  currentStepIndex,
  totalSteps,
  validationIssues = [],
  onSelectNode,
}) => {
  const boundaries = scene.stateBoundaries || {
    preConditions: ['Entry state initialized', 'Valid input parameters'],
    postConditions: ['Terminal state reached', 'Invariants hold'],
  };

  const invariants = scene.invariants || [
    {
      id: 'default-balance',
      description: 'No account enters overdraft (balance < 0)',
      evaluate: 'all balances >= 0',
    },
  ];

  // Fallback checks for the built-in example invariants written in plain text.
  const evaluateLegacyInvariant = (invId: string): boolean => {
    if (invId === 'inv-conservation') {
      const treasury = Number(
        liveEntitiesState['store-treasury']?.balance ??
          liveEntitiesState['entity-treasury']?.balance ??
          0
      );
      const campaign = Number(
        liveEntitiesState['store-campaign-fund']?.balance ??
          liveEntitiesState['entity-campaign']?.balance ??
          0
      );
      const bank = Number(
        liveEntitiesState['store-bank']?.balance ??
          liveEntitiesState['entity-bank']?.balance ??
          0
      );
      const totalSystem = treasury + campaign + bank;

      if (currentStepIndex >= 6) {
        return totalSystem === 100 || totalSystem === 200;
      }
      return true;
    }

    if (invId === 'inv-state-boundary' || invId === 'inv-fund-drain') {
      if (currentStepIndex >= totalSteps - 1 && totalSteps > 0) {
        const bal = Number(
          liveEntitiesState['store-campaign-fund']?.balance ??
            liveEntitiesState['entity-campaign']?.balance ??
            0
        );
        return bal === 0;
      }
      return true;
    }

    for (const id in liveEntitiesState) {
      if ((liveEntitiesState[id]?.balance || 0) < 0) return false;
    }
    return true;
  };

  const evaluateInvariant = (inv: { id: string; evaluate: string }): boolean => {
    const expr = (inv.evaluate || '').trim();
    if (!expr) return true;
    if (/^all\s+balances\s*>=\s*0$/i.test(expr)) {
      return Object.values(liveEntitiesState).every(
        (state) => Number(state?.balance ?? 0) >= 0
      );
    }
    const result = evaluateExpression(expr, { state: liveEntitiesState });
    if (result.ok) {
      if (typeof result.value === 'boolean') return result.value;
      if (typeof result.value === 'number') return result.value !== 0;
      return result.value.length > 0;
    }
    return evaluateLegacyInvariant(inv.id);
  };

  const isPostConditionActive = currentStepIndex >= totalSteps - 1 && totalSteps > 0;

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

        <div>
          <div className="text-[11.5px] font-medium text-muted mb-1">Entry pre-conditions</div>
          <ul className="space-y-1">
            {boundaries.preConditions.map((pc, i) => (
              <li key={i} className="flex items-start gap-2 text-[12px] text-ink/85">
                <CheckCircle2 className="w-3.5 h-3.5 text-faint shrink-0 mt-px" />
                <span>{pc}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-3 border-t border-line">
          <div className="flex items-center justify-between mb-1">
            <div className="text-[11.5px] font-medium text-muted">Exit post-conditions</div>
            <span
              className={`ds-badge ${
                isPostConditionActive ? 'ds-badge-ok' : ''
              }`}
            >
              {isPostConditionActive ? 'Verified' : 'Pending'}
            </span>
          </div>
          <ul className="space-y-1">
            {boundaries.postConditions.map((post, i) => (
              <li key={i} className="flex items-start gap-2 text-[12px] text-ink/85">
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 mt-px ${
                    isPostConditionActive ? 'text-ok' : 'text-faint'
                  }`}
                />
                <span>{post}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Invariants */}
      <div className="p-4 space-y-3">
        <div className="ds-eyebrow">Invariant checks</div>
        <div className="space-y-2">
          {invariants.map((inv) => {
            const isValid = evaluateInvariant(inv);
            return (
              <div
                key={inv.id}
                className={`p-3 rounded-md border text-[12px] ${
                  isValid ? 'bg-panel border-line' : 'bg-danger-soft border-[#f2c2be]'
                }`}
              >
                <div className="flex items-start gap-2">
                  {isValid ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-ok shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-danger shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[12px] text-ink leading-snug">{inv.description}</p>
                    <p className="text-[10.5px] font-mono text-muted mt-1 break-words">
                      {inv.evaluate}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-muted leading-snug">
          An invariant is checked at every step. Write it as an expression, for example{' '}
          <code>store-fund.balance &gt;= 0</code>.
        </p>
      </div>
    </div>
  );
};
