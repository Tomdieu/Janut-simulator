import React, { useEffect, useState } from 'react';
import {
  Copy,
  Check,
  X,
  Download,
  Link,
  FileCode,
  Share2,
  ExternalLink,
  Globe,
  Lock,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Scene } from '../../types/flow';
import { getShareableUrl, getShortShareableUrl } from '../../utils/shareUtils';
import { useAuthStore } from '../../store/useAuthStore';
import { useSimulationsStore } from '../../store/useSimulationsStore';
import posthog, { isPostHogConfigured } from '../../lib/posthog';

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
  const { currentUser, isAuthenticated } = useAuthStore();
  const { createShareLink, unpublishSimulation } = useSimulationsStore();

  const [includeStep, setIncludeStep] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [copiedMd, setCopiedMd] = useState<boolean>(false);
  const [publicSlug, setPublicSlug] = useState<string | null>(scene.shareSlug || null);
  const [working, setWorking] = useState<boolean>(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const isOwner = Boolean(isAuthenticated && currentUser && scene.ownerId === currentUser.id);

  // The self-contained link packs the whole scene in the URL. It is compressed,
  // so it stays as short as possible.
  const stepValue = includeStep && currentStepIndex > 0 ? currentStepIndex : undefined;
  const [longUrl, setLongUrl] = useState<string>(() =>
    typeof window === 'undefined' ? '' : getShareableUrl(scene, stepValue)
  );

  useEffect(() => {
    let active = true;
    void getShortShareableUrl(scene, stepValue).then((url) => {
      if (active) setLongUrl(url);
    });
    return () => {
      active = false;
    };
  }, [scene, stepValue]);

  useEffect(() => {
    setPublicSlug(scene.shareSlug || null);
  }, [scene.id, scene.shareSlug]);

  if (!isOpen) return null;

  const stepSuffix =
    includeStep && currentStepIndex > 0 ? `?step=${currentStepIndex}` : '';
  const encodedUrl = longUrl;
  const publicUrl = publicSlug
    ? `${window.location.origin}/s/${encodeURIComponent(publicSlug)}${stepSuffix}`
    : null;
  const shareUrl = publicUrl || encodedUrl;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    if (isPostHogConfigured) {
      posthog.capture('share_link_copied', {
        scene_id: scene.id,
        link_type: publicUrl ? 'public' : 'long',
        includes_step: Boolean(stepSuffix) || (includeStep && currentStepIndex > 0),
      });
    }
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
        // cancelled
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
    if (isPostHogConfigured) {
      posthog.capture('simulation_exported', {
        scene_id: scene.id,
        flowchart_type: scene.flowchartType,
        node_count: scene.nodes.length,
        edge_count: scene.edges.length,
      });
    }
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
    if (isPostHogConfigured) {
      posthog.capture('share_link_copied', {
        scene_id: scene.id,
        link_type: 'markdown',
        includes_step: false,
      });
    }
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2500);
  };

  const handlePublish = async () => {
    setWorking(true);
    setLinkError(null);
    const res = await createShareLink(scene);
    setWorking(false);
    if (res.success && res.slug) {
      setPublicSlug(res.slug);
    } else {
      setLinkError(res.error || 'Could not create the public link.');
    }
  };

  const handleUnpublish = async () => {
    setWorking(true);
    setLinkError(null);
    const res = await unpublishSimulation(scene.id);
    setWorking(false);
    if (res.success) {
      setPublicSlug(null);
    } else {
      setLinkError(res.error || 'Could not remove the public link.');
    }
  };

  return (
    <div className="ds-modal-backdrop">
      <div className="ds-modal max-w-[520px]">
        {/* Header */}
        <div className="px-5 h-12 border-b border-line flex items-center justify-between shrink-0">
          <h3 className="text-[14px] font-semibold">Share simulation</h3>
          <button onClick={onClose} className="ds-icon-btn w-7 h-7" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Summary */}
          <div className="p-4 rounded-md border border-line bg-subtle">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium truncate">{scene.title}</span>
              <span className="ds-badge shrink-0">{scene.flowchartType}</span>
            </div>
            <p className="text-[12px] text-muted leading-relaxed mt-1.5">{scene.description}</p>
            <div className="flex items-center gap-2.5 pt-2.5 mt-2.5 border-t border-line text-[11px] font-mono text-faint">
              <span>{scene.nodes.length} nodes</span>
              <span>·</span>
              <span>{scene.edges.length} edges</span>
              {scene.swimlanes && (
                <>
                  <span>·</span>
                  <span>{scene.swimlanes.length} lanes</span>
                </>
              )}
            </div>
          </div>

          {/* Public link (stored in the database) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="ds-label !mb-0 inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                <span>Public link</span>
              </span>
              {publicUrl ? (
                <span className="ds-badge ds-badge-ok">Live</span>
              ) : (
                <span className="ds-badge">Not published</span>
              )}
            </div>

            {publicUrl ? (
              <>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Link className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      readOnly
                      value={publicUrl}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      className="ds-input ds-input-mono pl-8 truncate"
                    />
                  </div>
                  <button onClick={handleCopyLink} className="ds-btn ds-btn-primary shrink-0">
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy link</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-muted">
                    Short link saved to your account. Anyone can open a read-only copy.
                  </span>
                  {isOwner && (
                    <button
                      onClick={handleUnpublish}
                      disabled={working}
                      className="ds-btn ds-btn-ghost ds-btn-sm shrink-0 disabled:opacity-60"
                    >
                      {working ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>Make private</span>
                    </button>
                  )}
                </div>
              </>
            ) : isOwner ? (
              <>
                <button
                  onClick={handlePublish}
                  disabled={working}
                  className="ds-btn ds-btn-primary w-full disabled:opacity-60"
                >
                  {working ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Globe className="w-3.5 h-3.5" />
                  )}
                  <span>{working ? 'Publishing…' : 'Publish public link'}</span>
                </button>
                <p className="text-[11.5px] text-muted">
                  Saves this simulation to your account and gives it a short link you can
                  share. People who open it get a read-only copy unless you send an edit link as the
                  owner.
                </p>
              </>
            ) : (
              <>
                <p className="text-[11.5px] text-muted">
                  {isAuthenticated
                    ? 'Only the owner can publish a public link for this simulation. Fork it to make your own copy.'
                    : 'Sign in as the owner to publish a short public link. Until then, use the long link below.'}
                </p>
                {currentUser && scene.ownerId !== currentUser.id && (
                  <p className="text-[11px] text-faint">
                    This long link packs the whole model in the URL. It works for anyone, even without
                    an account.
                  </p>
                )}
              </>
            )}

            {linkError && (
              <div className="p-2.5 rounded-md bg-danger-soft border border-[#f2c2be] text-danger text-[12px] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{linkError}</span>
              </div>
            )}
          </div>

          {/* Long link fallback (no account needed) */}
          {!publicUrl && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label className="ds-label !mb-0">Self-contained link (works without sign-in)</label>
                {currentStepIndex > 0 && (
                  <label className="flex items-center gap-1.5 text-[11.5px] text-muted cursor-pointer hover:text-ink">
                    <input
                      type="checkbox"
                      checked={includeStep}
                      onChange={(e) => setIncludeStep(e.target.checked)}
                      className="accent-accent"
                    />
                    <span>Start at step {currentStepIndex + 1}</span>
                  </label>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Link className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                    className="ds-input ds-input-mono pl-8 truncate"
                  />
                </div>
                <button onClick={handleCopyLink} className="ds-btn ds-btn-primary shrink-0">
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                                          <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy link</span>
                  </>
                )}
                </button>
              </div>
              <p className="text-[11.5px] text-muted">
                Compressed link, {shareUrl.length} characters. It carries the whole model, so it
                works for anyone. Publish a public link to get the shortest link.
              </p>
            </div>
          )}

          {publicUrl && currentStepIndex > 0 && (
            <label className="flex items-center gap-1.5 text-[11.5px] text-muted cursor-pointer hover:text-ink">
              <input
                type="checkbox"
                checked={includeStep}
                onChange={(e) => setIncludeStep(e.target.checked)}
                className="accent-accent"
              />
              <span>Start at step {currentStepIndex + 1}</span>
            </label>
          )}

          {/* Secondary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 border-t border-line">
            <button onClick={handleNativeShare} className="ds-btn">
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Share via apps</span>
            </button>
            <button onClick={handleDownloadJson} className="ds-btn">
              <Download className="w-3.5 h-3.5" />
              <span>Export .flow.json</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted">
            <button
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
            >
              {copiedMd ? (
                <Check className="w-3.5 h-3.5 text-ok" />
              ) : (
                <FileCode className="w-3.5 h-3.5 text-faint" />
              )}
              <span>{copiedMd ? 'Markdown copied' : 'Copy Markdown snippet'}</span>
            </button>
            <span className="inline-flex items-center gap-1.5 text-faint">
              <Share2 className="w-3 h-3 text-faint" />
              <span>Anyone with the link can view and run it</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
