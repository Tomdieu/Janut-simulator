'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import posthog, { isPostHogConfigured } from '../lib/posthog';

const STORAGE_KEY = 'janut_onboarding_v1';

type TourStep = 'welcome' | 'build' | 'play' | 'state' | 'asserts' | 'done';

const TARGETS: Partial<Record<TourStep, string>> = {
  build: 'palette',
  play: 'play',
  state: 'state-tab',
  asserts: 'asserts-tab',
};

// On small screens the palette and right inspector live in sheets. Until the
// sheet is open, point at the header control that opens it.
const FALLBACK_TARGETS: Partial<Record<TourStep, string>> = {
  build: 'palette-trigger',
  state: 'inspector-trigger',
  asserts: 'inspector-trigger',
};

function isVisibleElement(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const style = window.getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden';
}

function findVisibleTarget(key: string): HTMLElement | null {
  const matches = Array.from(document.querySelectorAll(`[data-tour="${key}"]`));
  return (matches.find(isVisibleElement) as HTMLElement | undefined) ?? null;
}

function resolveTarget(step: TourStep): { key: string; fallback: boolean } | null {
  const key = TARGETS[step];
  if (key && findVisibleTarget(key)) return { key, fallback: false };
  const fallback = FALLBACK_TARGETS[step];
  if (fallback && findVisibleTarget(fallback)) return { key: fallback, fallback: true };
  return null;
}

const GUIDED_STEPS: TourStep[] = ['play', 'state', 'asserts'];

const COPY: Record<
  TourStep,
  { eyebrow: string; title: string; body: string; hint?: string; action?: string }
> = {
  welcome: {
    eyebrow: 'Quick tour · 30 seconds',
    title: 'See how this flow runs.',
    body: 'Run the example, watch the state change, and check the rules. Skip whenever you like.',
    action: 'Run this example',
  },
  build: {
    eyebrow: 'Quick tour · 30 seconds',
    title: 'Add your first block.',
    body: 'Pick a block in the palette. It lands on the canvas. Drag it to place it.',
    hint: 'Click a block to continue.',
  },
  play: {
    eyebrow: 'Step 1 of 3',
    title: 'Run the flow.',
    body: 'Press Play to trace it at full speed, or use Step to move one step at a time.',
    hint: 'Press Play to continue.',
  },
  state: {
    eyebrow: 'Step 2 of 3',
    title: 'Watch the state change.',
    body: 'The State tab shows every balance and variable at the current step.',
    hint: 'Open State to continue.',
  },
  asserts: {
    eyebrow: 'Step 3 of 3',
    title: 'Check the rules.',
    body: 'Asserts test rules like “all balances >= 0” at every step. A broken rule turns red.',
    hint: 'Open Asserts to finish.',
  },
  done: {
    eyebrow: 'Tour complete',
    title: 'That is the loop.',
    body: 'Run it, watch the state, check the asserts. Now change a rule and run it again.',
    action: 'Done',
  },
};

function cardPosition(step: TourStep, rect: DOMRect | null): React.CSSProperties {
  if (typeof window === 'undefined') return {};
  const CARD_W = 300;
  const CARD_H = 190;
  const margin = 12;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  if (step === 'welcome' || step === 'done' || !rect) {
    return { left: '50%', bottom: vw < 768 ? 190 : 112, transform: 'translateX(-50%)' };
  }

  if (step === 'build') {
    const left = Math.min(rect.right + 14, Math.max(margin, vw - CARD_W - margin));
    const top = Math.min(Math.max(rect.top + 36, margin), Math.max(margin, vh - CARD_H - margin));
    return { left, top };
  }

  const left = Math.min(
    Math.max(rect.left + rect.width / 2 - CARD_W / 2, margin),
    Math.max(margin, vw - CARD_W - margin)
  );
  if (rect.top > CARD_H + 28) {
    return { left, top: rect.top - 12, transform: 'translateY(-100%)' };
  }
  return { left, top: rect.bottom + 12 };
}

interface OnboardingTourProps {
  sceneId: string;
  hasNodes: boolean;
  hasRun: boolean;
  enabled?: boolean;
  inspectorOpen?: boolean;
}

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  sceneId,
  hasNodes,
  hasRun,
  enabled = true,
  inspectorOpen = false,
}) => {
  const [step, setStep] = useState<TourStep | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const mountedRef = React.useRef(false);

  // Show the tour once per browser until the user finishes or leaves it.
  useEffect(() => {
    if (mountedRef.current || !enabled) return;
    mountedRef.current = true;

    try {
      if (localStorage.getItem(STORAGE_KEY) === '1') return;
    } catch {
      // Storage can be blocked. Show the tour anyway.
    }
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has('share') || params.has('flow') || window.location.hash.includes('flow=')) {
        return;
      }
    } catch {
      // ignore
    }

    const initial: TourStep = hasNodes ? 'welcome' : 'build';
    setStep(initial);
    if (isPostHogConfigured) {
      posthog.capture('onboarding_shown', {
        scene_id: sceneId,
        path: hasNodes ? 'example' : 'blank',
        step: initial,
      });
    }
    // Only check on first mount. Later scene changes must not restart the tour.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  const finish = useCallback(
    (outcome: 'completed' | 'skipped', stepAtEnd: TourStep | null) => {
      try {
        localStorage.setItem(STORAGE_KEY, '1');
      } catch {
        // ignore
      }
      if (isPostHogConfigured) {
        posthog.capture(outcome === 'completed' ? 'onboarding_completed' : 'onboarding_skipped', {
          scene_id: sceneId,
          step: stepAtEnd,
          outcome,
        });
      }
      setStep(null);
      setRect(null);
    },
    [sceneId]
  );

  const advance = useCallback(() => {
    setStep((current) => {
      if (!current) return current;
      switch (current) {
        case 'welcome':
          return 'play';
        case 'play':
          return 'state';
        case 'state':
          return 'asserts';
        case 'asserts':
          return 'done';
        default:
          return current;
      }
    });
  }, []);

  // Measure the highlighted control for the current step.
  useEffect(() => {
    if (!step) return;
    if (!TARGETS[step]) {
      setRect(null);
      return;
    }

    let frame: number | null = null;
    const update = () => {
      const resolved = resolveTarget(step);
      const el = resolved ? findVisibleTarget(resolved.key) : null;
      setRect(el ? el.getBoundingClientRect() : null);
    };
    const scheduleUpdate = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        update();
      });
    };

    update();
    window.addEventListener('resize', scheduleUpdate);
    window.addEventListener('scroll', scheduleUpdate, true);

    // Mobile sheets mount their contents only while open, so re-measure when
    // the highlighted control appears or disappears.
    const observer = new MutationObserver(scheduleUpdate);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('scroll', scheduleUpdate, true);
    };
  }, [step, inspectorOpen]);

  // Run started or stepped: move from the Play coach mark to the State tab.
  useEffect(() => {
    if (step === 'play' && hasRun) {
      setStep('state');
    }
  }, [step, hasRun]);

  // Guided interaction: click the highlighted control to move on.
  // Any click outside the card and the control ends the tour as free interaction.
  useEffect(() => {
    if (!step) return;
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-tour-card]')) return;

      const resolved = resolveTarget(step);
      if (resolved && target.closest(`[data-tour="${resolved.key}"]`)) {
        if (resolved.fallback) {
          // Let the trigger open the palette or inspector; stay on this step
          // until the user clicks the actual control inside the panel.
          return;
        }
        if (step === 'build') {
          finish('completed', 'build');
        } else if (step === 'asserts') {
          // Inside a modal sheet the card behind the sheet is inert, so end
          // the tour when the last tab is clicked instead of showing a card
          // that cannot be interacted with until the sheet closes.
          if (target.closest('[data-slot="sheet-content"]')) {
            finish('completed', 'asserts');
          } else {
            // The final card follows the Asserts tab.
            setStep('done');
          }
        } else {
          advance();
        }
        return;
      }
      finish('skipped', step);
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [step, advance, finish]);

  useEffect(() => {
    if (!step) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        finish('skipped', step);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [step, finish]);

  const position = useMemo(() => cardPosition(step ?? 'welcome', rect), [step, rect]);

  if (!step) return null;
  const copy = COPY[step];
  const guidedIndex = GUIDED_STEPS.indexOf(step);

  return (
    <>
      {rect && (
        <div
          aria-hidden
          className="fixed pointer-events-none z-[90] rounded-lg transition-all duration-200"
          style={{
            top: rect.top - 4,
            left: rect.left - 4,
            width: rect.width + 8,
            height: rect.height + 8,
            boxShadow: '0 0 0 9999px rgba(24, 24, 27, 0.42), 0 0 0 2px var(--color-accent)',
          }}
        />
      )}
      <div
        data-tour-card
        role="dialog"
        aria-label="Onboarding tour"
        className="fixed z-[95] w-[300px] max-w-[calc(100vw-24px)] rounded-[10px] border border-line bg-panel p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_16px_40px_-12px_rgba(0,0,0,0.25)]"
        style={position}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="ds-eyebrow">{copy.eyebrow}</div>
          {guidedIndex >= 0 && (
            <div className="flex items-center gap-1" aria-hidden>
              {GUIDED_STEPS.map((s, i) => (
                <span
                  key={s}
                  className={`h-1.5 rounded-full transition-all ${
                    i === guidedIndex ? 'w-4 bg-accent' : 'w-1.5 bg-line-strong'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
        <h3 className="mt-2 text-[14px] font-semibold text-ink">{copy.title}</h3>
        <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{copy.body}</p>
        {copy.hint && (
          <p className="mt-2.5 text-[11.5px] font-medium text-accent">{copy.hint}</p>
        )}

        <div className="mt-3 flex items-center justify-between gap-2">
          {copy.action ? (
            <button
              type="button"
              className="ds-btn ds-btn-primary ds-btn-sm"
              onClick={() => {
                if (step === 'welcome') {
                  if (isPostHogConfigured) {
                    posthog.capture('onboarding_started', { scene_id: sceneId, path: 'example' });
                  }
                  advance();
                } else {
                  finish('completed', step);
                }
              }}
            >
              {copy.action}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="ds-btn ds-btn-ghost ds-btn-sm"
            onClick={() => finish('skipped', step)}
          >
            Skip tour
          </button>
        </div>
      </div>
    </>
  );
};

export default OnboardingTour;
