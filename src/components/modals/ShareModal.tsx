import React, { useState } from 'react';
import {
  Share2,
  Copy,
  Check,
  X,
  Download,
  Link,
  Layers,
  Sparkles,
  ExternalLink,
  Play,
  FileCode,
} from 'lucide-react';
import { Scene } from '../../types/flow';
import { getShareableUrl } from '../../utils/shareUtils';

interface ShareModalProps {
  scene: Scene;
  currentStepIndex?: number;
  isOpen: boolean;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  scene,
  currentStepIndex = 0,
  isOpen,
  onClose,
}) => {
  const [includeStep, setIncludeStep] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [copiedMd, setCopiedMd] = useState<boolean>(false);

  if (!isOpen) return null;

  const shareUrl = getShareableUrl(scene, includeStep ? currentStepIndex : undefined);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Flow Simulator: ${scene.title}`,
          text: `Interactive ${scene.flowchartType} simulation: ${scene.description}`,
          url: shareUrl,
        });
      } catch {
        // User cancelled or share failed
      }
    } else {
      handleCopyLink();
    }
  };

  const handleDownloadJson = () => {
    const jsonStr = JSON.stringify(scene, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${scene.id || 'flow-simulation'}.flow.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyMarkdown = () => {
    const md = `### [${scene.title}](${shareUrl})
**Architecture**: ${scene.flowchartType.toUpperCase()}
**Description**: ${scene.description}
- **Elements**: ${scene.nodes.length} nodes
- **Connections**: ${scene.edges.length} flow edges
${scene.swimlanes ? `- **Swimlanes**: ${scene.swimlanes.map((s) => s.name).join(', ')}\n` : ''}
👉 [Run & Step Through Interactive Simulation](${shareUrl})`;
    navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Share Simulation</h3>
              <p className="text-[11px] text-slate-400">
                Share this exact flowchart model with anyone via web link or file
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Simulation Summary Box */}
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-100 truncate max-w-[280px]">
                {scene.title}
              </span>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800/60">
                {scene.flowchartType}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              {scene.description}
            </p>
            <div className="flex items-center gap-3 pt-1 text-[10px] font-mono text-slate-400">
              <span>{scene.nodes.length} Elements</span>
              <span>·</span>
              <span>{scene.edges.length} Flow Edges</span>
              {scene.swimlanes && (
                <>
                  <span>·</span>
                  <span>{scene.swimlanes.length} Lanes</span>
                </>
              )}
            </div>
          </div>

          {/* Shareable Link Input with Copy Button */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-300">
                Interactive Web Link
              </label>
              {currentStepIndex > 0 && (
                <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer hover:text-slate-200">
                  <input
                    type="checkbox"
                    checked={includeStep}
                    onChange={(e) => setIncludeStep(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950 text-sky-500 focus:ring-sky-500"
                  />
                  <span>Include current step ({currentStepIndex + 1})</span>
                </label>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-lg pl-8 pr-3 py-2 text-xs font-mono text-slate-300 focus:outline-none focus:border-sky-500 selection:bg-sky-500/30 truncate"
                />
                <Link className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5 pointer-events-none" />
              </div>
              <button
                onClick={handleCopyLink}
                className="flex items-center gap-1.5 px-4 py-2 bg-sky-400 hover:bg-sky-300 text-slate-950 rounded-lg font-semibold text-xs transition-colors shrink-0 shadow-sm"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Secondary Actions: Native Share, Download file, Markdown */}
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-800">
            <button
              onClick={handleNativeShare}
              className="flex items-center justify-center gap-2 p-2.5 rounded-lg border border-slate-800 bg-slate-950 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
              <span>Share via OS / Apps</span>
            </button>

            <button
              onClick={handleDownloadJson}
              className="flex items-center justify-center gap-2 p-2.5 rounded-lg border border-slate-800 bg-slate-950 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export .flow.json File</span>
            </button>
          </div>

          <div className="flex justify-between items-center text-[11px] text-slate-400 pt-1">
            <button
              onClick={handleCopyMarkdown}
              className="hover:text-slate-200 transition-colors flex items-center gap-1.5"
            >
              {copiedMd ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <FileCode className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>{copiedMd ? 'Markdown copied!' : 'Copy Markdown spec snippet'}</span>
            </button>
            <span className="text-[10px] text-slate-500">Anyone opening this link can view & play</span>
          </div>
        </div>
      </div>
    </div>
  );
};
