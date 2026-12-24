import React, { useMemo, useState } from 'react';
import { Copy, Check, Sparkles, X } from 'lucide-react';
import { Scene } from '../../types/flow';
import { validateScene } from '../../lib/sceneValidation';
import posthog, { isPostHogConfigured } from '../../lib/posthog';

interface AiGenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadScene: (loadedScene: Scene) => void;
}

const BASE_PROMPT = `Write a Janut Simulator scene as JSON only.

Rules:
- Return only valid JSON. No markdown, no comments, no text before or after.
- Use the exact field names from the schema.
- Every node needs a unique id, a type, a title, and a position.
- Every edge needs a unique id, sourceNodeId, sourcePort, targetNodeId, and targetPort.
- Edge endpoints must point to existing node ids.

Scene fields:
- id (string)
- title (string)
- subtitle (string)
- description (string)
- category (string)
- flowchartType: "process", "swimlane", "dfd", or "system"
- nodes (array)
- edges (array)

Node types:
- start_end: needs subType "start" or "end"
- process: action step
- decision: needs ruleType; use ports out_true and out_false
- input_output: needs ioType ("input" or "output") and resourceType
- data_store: needs storageType and state
- fork_join: needs subType ("fork" or "join") and threadsCount
- loop: needs loopVariable, maxIterations, and loopCondition
- actor: needs role and avatarColor

Ports:
- Default nodes: in, out
- decision: in, out_true, out_false
- fork_join fork: in, out_a, out_b
- loop: in, loop_continue, loop_exit

Put nodes left to right. Use x positions 40, 260, 480, 700 and y 120.

User idea:
`;

export const AiGenerateModal: React.FC<AiGenerateModalProps> = ({
  isOpen,
  onClose,
  onLoadScene,
}) => {
  const [idea, setIdea] = useState('');
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const prompt = useMemo(() => `${BASE_PROMPT}${idea.trim() || 'Describe your flow here.'}`, [idea]);

  if (!isOpen) return null;

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    if (isPostHogConfigured) posthog.capture('ai_prompt_copied');
  };

  const handleImport = () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(result);
    } catch (err: any) {
      setError(`JSON parse error: ${err.message}`);
      return;
    }

    const validation = validateScene(parsed);
    if (!validation.ok || !validation.scene) {
      setError(validation.errors.join(' '));
      return;
    }

    setError(null);
    if (isPostHogConfigured) posthog.capture('ai_simulation_imported', { scene_id: validation.scene.id });
    onLoadScene(validation.scene);
    onClose();
  };

  return (
    <div className="ds-modal-backdrop">
      <div className="ds-modal max-w-[720px] max-h-[85vh]">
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
              placeholder="Example: A user signs up, verifies email, then gets a welcome message."
              className="ds-input min-h-[90px] resize-y"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="ds-label !mb-0">Prompt to copy</label>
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
              className="ds-input min-h-[180px] resize-y font-mono text-[11.5px]"
            />
            <p className="text-[11.5px] text-muted">
              Copy this prompt, paste it into your AI, then paste the AI result below.
            </p>
          </div>

          <div className="space-y-2">
            <label className="ds-label">AI result (JSON)</label>
            <textarea
              value={result}
              onChange={(e) => setResult(e.target.value)}
              placeholder='Paste the JSON returned by the AI here.'
              className="ds-input min-h-[160px] resize-y font-mono text-[11.5px]"
            />
            {error && (
              <div className="p-2.5 rounded-md bg-danger-soft border border-[#f2c2be] text-danger text-[12px]">
                {error}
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
