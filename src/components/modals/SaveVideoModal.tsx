import React, { useState } from 'react';
import {
  Download,
  Video,
  X,
  Check,
  RotateCcw,
  Sparkles,
  Film,
  Monitor,
  Clock,
  HardDrive,
} from 'lucide-react';
import { Scene } from '../../types/flow';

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
  const fileName = `${(scene.id || 'flow-simulation').toLowerCase().replace(/[^a-z0-9_-]/g, '_')}-animation.webm`;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Simulation Video Ready!</h3>
              <p className="text-[11px] text-slate-400">
                Animation finished. Review the recording below and save it to your device.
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

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {/* HTML5 Video Player Preview */}
          <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black aspect-video shadow-2xl group">
            <video
              src={videoUrl}
              controls
              autoPlay
              loop
              playsInline
              className="w-full h-full object-contain"
            />
          </div>

          {/* Video Metadata Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-3">
              <Monitor className="w-4 h-4 text-sky-400 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-mono">Resolution</div>
                <div className="text-xs font-semibold text-slate-200">1080p Full HD</div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-3">
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-mono">Duration</div>
                <div className="text-xs font-semibold text-slate-200">{durationSeconds.toFixed(1)}s</div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-3">
              <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-mono">Format & Size</div>
                <div className="text-xs font-semibold text-slate-200">WebM ({fileSizeMB} MB)</div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <button
              onClick={onRecordAgain}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Record Again</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 rounded-lg transition-colors"
              >
                Close
              </button>

              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs rounded-lg shadow-lg shadow-emerald-500/25 transition-all transform active:scale-95"
              >
                {downloaded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Saved!</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Save Video (.webm)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 text-center">
            The video is fully ready to share, upload to YouTube, presentation decks, or drag directly into Slack/Discord.
          </p>
        </div>
      </div>
    </div>
  );
};
