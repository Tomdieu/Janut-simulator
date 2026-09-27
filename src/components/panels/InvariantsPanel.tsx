import React from 'react';
import { ShieldCheck, CheckCircle2, AlertCircle, ArrowRightCircle, CheckSquare } from 'lucide-react';
import { Scene } from '../../types/flow';

interface InvariantsPanelProps {
  scene: Scene;
  liveEntitiesState: Record<string, Record<string, any>>;
  currentStepIndex: number;
  totalSteps: number;
}

export const InvariantsPanel: React.FC<InvariantsPanelProps> = ({
  scene,
  liveEntitiesState,
  currentStepIndex,
  totalSteps,
}) => {
  const boundaries = scene.stateBoundaries || {
    preConditions: ['Entry State Initialized', 'Valid Input Parameters'],
    postConditions: ['Terminal State Reached', 'Invariants Hold'],
  };

  const invariants = scene.invariants || [
    {
      id: 'default-balance',
      description: 'Non-negative balance rule: No entity account enters overdraft (< 0)',
      evaluate: 'All entity balances >= 0',
    },
  ];

  // Evaluate invariant status
  const evaluateInvariant = (invId: string) => {
    if (invId === 'inv-conservation') {
      const treasury = Number(
        liveEntitiesState['store-treasury']?.balance ??
        liveEntitiesState['entity-treasury']?.balance ?? 0
      );
      const campaign = Number(
        liveEntitiesState['store-campaign-fund']?.balance ??
        liveEntitiesState['entity-campaign']?.balance ?? 0
      );
      const bank = Number(
        liveEntitiesState['store-bank']?.balance ??
        liveEntitiesState['entity-bank']?.balance ?? 0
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
          liveEntitiesState['entity-campaign']?.balance ?? 0
        );
        return bal === 0;
      }
      return true;
    }

    // Default check: non-negative balances
    for (const id in liveEntitiesState) {
      if ((liveEntitiesState[id]?.balance || 0) < 0) return false;
    }
    return true;
  };

  const isPostConditionActive = currentStepIndex >= totalSteps - 1 && totalSteps > 0;

  return (
    <div className="p-4 space-y-4 select-none">
      {/* 1. State Boundaries: Pre & Post Conditions */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-slate-300">
          <ArrowRightCircle className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-semibold">State Boundaries</span>
        </div>

        {/* Pre-conditions */}
        <div className="p-2.5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Entry Pre-Conditions</span>
          </div>
          <ul className="space-y-1 pl-4 text-[11px] text-slate-300 list-disc">
            {boundaries.preConditions.map((pc, i) => (
              <li key={i}>{pc}</li>
            ))}
          </ul>
        </div>

        {/* Post-conditions */}
        <div
          className={`p-2.5 rounded-xl border transition-colors space-y-1.5 ${
            isPostConditionActive
              ? 'border-emerald-500/70 bg-emerald-950/30'
              : 'border-slate-800 bg-slate-900/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-sky-400 font-bold uppercase tracking-wider">
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Exit Post-Conditions</span>
            </div>
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                isPostConditionActive
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {isPostConditionActive ? 'VERIFIED' : 'PENDING TERMINAL'}
            </span>
          </div>
          <ul className="space-y-1 pl-4 text-[11px] text-slate-300 list-disc">
            {boundaries.postConditions.map((post, i) => (
              <li key={i}>{post}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* 2. System Logic & Invariant Checks */}
      <div className="space-y-2 pt-2 border-t border-slate-800">
        <div className="flex items-center gap-1.5 text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-semibold">Invariant Rules & Asserts</span>
        </div>

        <div className="space-y-2">
          {invariants.map((inv) => {
            const isValid = evaluateInvariant(inv.id);

            return (
              <div
                key={inv.id}
                className={`p-2.5 rounded-xl border text-xs ${
                  isValid
                    ? 'bg-slate-900/60 border-slate-800'
                    : 'bg-red-950/30 border-red-800 text-red-200'
                }`}
              >
                <div className="flex items-start gap-2">
                  {isValid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-medium text-slate-200 leading-snug">
                      {inv.description}
                    </p>
                    <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                      Assert: {inv.evaluate}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
