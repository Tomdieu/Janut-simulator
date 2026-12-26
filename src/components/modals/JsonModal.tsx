import React, { useEffect, useState } from 'react';
import { Download, Upload, Copy, Check, X, AlertTriangle } from 'lucide-react';
import { Scene } from '../../types/flow';
import posthog, { isPostHogConfigured } from '../../lib/posthog';
import { validateScene } from '../../lib/sceneValidation';
import { SimulationCompiler } from '../../engine/simulationEngine';

interface JsonModalProps {
  scene: Scene;
  isOpen: boolean;
  onClose: () => void;
  onLoadScene: (loadedScene: Scene) => void;
}

export const JsonModal: React.FC<JsonModalProps> = ({
  scene,
  isOpen,
  onClose,
  onLoadScene,
}) => {
  const [jsonText, setJsonText] = useState<string>(() => JSON.stringify(scene, null, 2));
  const [copied, setCopied] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [pendingScene, setPendingScene] = useState<Scene | null>(null);

  // Load the active scene's JSON each time the modal opens and clear stale feedback.
  useEffect(() => {
    if (!isOpen) return;
    setJsonText(JSON.stringify(scene, null, 2));
    setErrorMsg(null);
    setWarnings([]);
    setPendingScene(null);
    setCopied(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const commitImport = (loadedScene: Scene) => {
    setErrorMsg(null);
    setWarnings([]);
    setPendingScene(null);
    if (isPostHogConfigured) posthog.capture('scene_json_imported', { scene_id: loadedScene.id });
    onLoadScene(loadedScene);
    onClose();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonText);
    if (isPostHogConfigured) posthog.capture('scene_json_copied', { scene_id: scene.id });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (isPostHogConfigured) posthog.capture('scene_json_downloaded', { scene_id: scene.id });
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${scene.id || 'flow-scene'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    setWarnings([]);
    setPendingScene(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch (err: any) {
      setErrorMsg(`JSON parse error: ${err.message}`);
      if (isPostHogConfigured) posthog.captureException(err, { context: 'json_import', scene_id: scene.id });
      return;
    }

    const result = validateScene(parsed);
    if (!result.ok || !result.scene) {
      setErrorMsg(`Cannot import scene:\n${result.errors.join('\n')}`);
      return;
    }

    // Run the same structural/expression checks the engine uses before loading.
    const issues = SimulationCompiler.validateScene(result.scene);
    if (issues.length > 0) {
      setErrorMsg(null);
      setWarnings(issues.map((issue) => issue.message));
      setPendingScene(result.scene);
      return;
    }

    commitImport(result.scene);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        setJsonText(text);
        setWarnings([]);
        setPendingScene(null);
        const parsed = JSON.parse(text);
        const result = validateScene(parsed);
        if (!result.ok) {
          setErrorMsg(`The file is not a valid scene:\n${result.errors.join('\n')}`);
        } else {
          setErrorMsg(null);
        }
      } catch (err: any) {
        setErrorMsg(`Could not parse the file: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="ds-modal-backdrop">
      <div className="ds-modal max-w-[680px] max-h-[85vh]">
        {/* Header */}
        <div className="px-5 h-12 border-b border-line flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-[14px] font-semibold">Scene JSON</h3>
          </div>
          <button onClick={onClose} className="ds-icon-btn w-7 h-7" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="ds-label !mb-0">Model payload</span>
              <div className="flex items-center gap-1">
                <button onClick={handleCopy} className="ds-btn ds-btn-ghost ds-btn-sm">
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-ok" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button onClick={handleDownload} className="ds-btn ds-btn-ghost ds-btn-sm">
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .json</span>
                </button>
              </div>
            </div>

            <textarea
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setErrorMsg(null);
                setWarnings([]);
                setPendingScene(null);
              }}
              rows={14}
              spellCheck={false}
              className="ds-textarea ds-input-mono bg-subtle leading-relaxed"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-2.5 rounded-md bg-danger-soft border border-[#f2c2be] text-danger text-[12px] whitespace-pre-line"
            >
              {errorMsg}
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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
            <label className="ds-btn ds-btn-sm cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Import file</span>
              <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
            </label>

            <div className="flex items-center gap-2">
              <button onClick={onClose} className="ds-btn ds-btn-ghost ds-btn-sm">
                Cancel
              </button>
              <button onClick={handleImport} className="ds-btn ds-btn-primary ds-btn-sm">
                Apply scene
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
