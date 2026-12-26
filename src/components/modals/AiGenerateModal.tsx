import React, { useMemo, useState } from 'react';
import { Copy, Check, Sparkles, X, AlertTriangle } from 'lucide-react';
import { Scene } from '../../types/flow';
import { validateScene } from '../../lib/sceneValidation';
import { SimulationCompiler } from '../../engine/simulationEngine';
import {
  AI_PROMPT_EXAMPLES,
  buildAiPrompt,
  extractJsonFromAiResponse,
} from '../../data/aiSimulationPrompt';
import posthog, { isPostHogConfigured } from '../../lib/posthog';

interface AiGenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadScene: (loadedScene: Scene) => void;
}

export const AiGenerateModal: React.FC<AiGenerateModalProps> = ({
  isOpen,
  onClose,
  onLoadScene,
}) => {
  const [idea, setIdea] = useState('');
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  const [pendingScene, setPendingScene] = useState<Scene | null>(null);

  const prompt = useMemo(() => buildAiPrompt(idea), [idea]);

  if (!isOpen) return null;

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    if (isPostHogConfigured) posthog.capture('ai_prompt_copied');
  };

  const commitImport = (scene: Scene) => {
    setError(null);
    setWarnings([]);
    setPendingScene(null);
    if (isPostHogConfigured) {
      posthog.capture('ai_simulation_imported', { scene_id: scene.id });
    }
    onLoadScene(scene);
    onClose();
  };

  const handleImport = () => {
    setWarnings([]);
    setPendingScene(null);
    const cleaned = extractJsonFromAiResponse(result);
    if (!cleaned) {
      setError('Paste the JSON returned by your AI before importing.');
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch (err: any) {
      setError(`JSON parse error: ${err.message}`);
      return;
    }

    const validation = validateScene(parsed);
    if (!validation.ok || !validation.scene) {
      setError(`Cannot import scene:\n${validation.errors.join('\n')}`);
      return;
    }

    // Dry-run engine validation to surface graph/expression issues before importing.
    const issues = SimulationCompiler.validateScene(validation.scene);
    if (issues.length > 0) {
      setError(null);
      setWarnings(issues.map((i) => i.message));
      setPendingScene(validation.scene);
      return;
    }

    commitImport(validation.scene);
  };

  return (
    <div className="ds-modal-backdrop">
      <div className="ds-modal max-w-[760px] max-h-[88vh]">
        <div className="px-5 h-12 border-b border-line flex items-center justify-between shrink-0">
          <h3 className="text-[14px] font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Generate a simulation with AI
          </h3>
          <button onClick={onClose} className="ds-icon-btn w-7 h-7" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          <div className="space-y-2">
            <label className="ds-label">Your idea</label>
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Describe your scenario, inputs/variables, rules, branches, loops, or outputs."
              className="ds-input min-h-[90px] resize-y"
            />
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-faint mr-1">Try:</span>
              {AI_PROMPT_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => setIdea(ex.idea)}
                  className="text-[11px] px-2 py-0.5 rounded border border-line bg-subtle text-muted hover:text-ink hover:border-line-strong transition-colors"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label className="ds-label !mb-0">Prompt to copy</label>
                <span className="text-[11px] text-faint">
                  Full schema · variables · expressions · 2 verified examples
                </span>
              </div>
              <button onClick={handleCopyPrompt} className="ds-btn ds-btn-primary ds-btn-sm">
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy prompt</span>
                  </>
                )}
              </button>
            </div>
            <textarea
              value={prompt}
              readOnly
              className="ds-input min-h-[210px] resize-y font-mono text-[11px] leading-relaxed"
            />
            <p className="text-[11.5px] text-muted">
              Copy this prompt into ChatGPT, Claude, Gemini, or any AI model, then paste the JSON response below.
            </p>
          </div>

          <div className="space-y-2">
            <label className="ds-label">AI result (JSON)</label>
            <textarea
              value={result}
              onChange={(e) => {
                setResult(e.target.value);
                if (error) setError(null);
                if (warnings.length > 0) setWarnings([]);
                if (pendingScene) setPendingScene(null);
              }}
              placeholder="Paste the JSON returned by the AI here (markdown fences are stripped automatically)."
              className="ds-input min-h-[160px] resize-y font-mono text-[11.5px]"
            />
            {error && (
              <div
                role="alert"
                className="p-2.5 rounded-md bg-danger-soft border border-[#f2c2be] text-danger text-[12px] whitespace-pre-line"
              >
                {error}
              </div>
            )}
            {warnings.length > 0 && (
              <div
                role="status"
                className="p-2.5 rounded-md bg-warn-soft border border-[#ecd3a1] text-warn text-[12px] space-y-2"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-medium">
                      This scene has issues. You can still import it, but it may not run as expected:
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {warnings.map((warning, index) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                {pendingScene && (
                  <button
                    type="button"
                    onClick={() => commitImport(pendingScene)}
                    className="ds-btn ds-btn-sm"
                  >
                    Import anyway
                  </button>
                )}
              </div>
            )}
            <button onClick={handleImport} className="ds-btn ds-btn-primary w-full">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Import simulation</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
