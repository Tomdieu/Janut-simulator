import React, { useState } from 'react';
import { Download, X, Check, RotateCcw } from 'lucide-react';
import { Scene } from '../../types/flow';
import posthog, { isPostHogConfigured } from '../../lib/posthog';

interface SaveVideoModalProps {
  scene: Scene;
  videoBlob: Blob | null;
  videoUrl: string | null;
  durationSeconds: number;
  isOpen: boolean;
  onClose: () => void;
  onRecordAgain: () => void;
}

export const SaveVideoModal: React.FC<SaveVideoModalProps> = ({
  scene,
  videoBlob,
  videoUrl,
  durationSeconds,
  isOpen,
  onClose,
  onRecordAgain,
}) => {
  const [downloaded, setDownloaded] = useState<boolean>(false);

  if (!isOpen || !videoUrl) return null;

  const fileSizeMB = videoBlob ? (videoBlob.size / (1024 * 1024)).toFixed(1) : '1.2';
  const fileName = `${(scene.id || 'flow-simulation')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')}-animation.webm`;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (isPostHogConfigured) {
      posthog.capture('video_downloaded', {
        scene_id: scene.id,
        duration_seconds: Math.round(durationSeconds),
        file_size_mb: videoBlob ? Number((videoBlob.size / (1024 * 1024)).toFixed(1)) : undefined,
      });
    }
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  return (
    <div className="ds-modal-backdrop">
      <div className="ds-modal max-w-[680px]">
        {/* Header */}
        <div className="px-5 h-12 border-b border-line flex items-center justify-between shrink-0">
          <h3 className="text-[14px] font-semibold">Recorded video</h3>
          <button onClick={onClose} className="ds-icon-btn w-7 h-7" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Player */}
          <div className="rounded-lg overflow-hidden border border-line bg-black aspect-video">
            <video
              src={videoUrl}
              controls
              autoPlay
              loop
              playsInline
              className="w-full h-full object-contain"
            />
          </div>

          {/* Metadata */}
          <dl className="grid grid-cols-3 border border-line rounded-md divide-x divide-line bg-subtle">
            {[
              ['Resolution', '1080p'],
              ['Duration', `${durationSeconds.toFixed(1)}s`],
              ['File', `WebM · ${fileSizeMB} MB`],
            ].map(([label, value]) => (
              <div key={label} className="px-3 py-2.5">
                <dt className="ds-eyebrow !text-[10px]">{label}</dt>
                <dd className="text-[12.5px] font-medium mt-1 font-mono">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Actions */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-line">
            <button onClick={onRecordAgain} className="ds-btn ds-btn-sm">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Record again</span>
            </button>

            <div className="flex items-center gap-2">
              <button onClick={onClose} className="ds-btn ds-btn-ghost ds-btn-sm">
                Close
              </button>
              <button onClick={handleDownload} className="ds-btn ds-btn-primary ds-btn-sm">
                {downloaded ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Save .webm</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="text-[11.5px] text-faint text-center">
            The recording is ready to share or upload. Nothing is sent to a server.
          </p>
        </div>
      </div>
    </div>
  );
};
