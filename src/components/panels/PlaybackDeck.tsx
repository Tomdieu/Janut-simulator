import React from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  RotateCcw,
  Gauge,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import { SimulationStepRecord } from '../../types/flow';
import { branchLabelText } from './ExecutionDetailsCard';
import { getStepStatus } from '../../engine/executionAnalysis';

interface PlaybackDeckProps {
  status: 'idle' | 'running' | 'paused' | 'completed';
  currentStepIndex: number;
  totalSteps: number;
  currentStepRecord?: SimulationStepRecord;
  speedMultiplier: number;
  isRecording?: boolean;
  recordingProgress?: { currentStep: number; totalSteps: number; elapsedSeconds: number } | null;
  onPlay: () => void;
  onPause: () => void;
  onStepForward: () => void;
  onStepBack: () => void;
  onReset: () => void;
  onChangeSpeed: (speed: number) => void;
  onStartRecording?: () => void;
  onStopRecording?: () => void;
}

export const PlaybackDeck: React.FC<PlaybackDeckProps> = ({
  status,
  currentStepIndex,
  totalSteps,
  currentStepRecord,
  speedMultiplier,
  isRecording = false,
  recordingProgress = null,
  onPlay,
  onPause,
  onStepForward,
  onStepBack,
  onReset,
  onChangeSpeed,
  onStartRecording,
  onStopRecording,
}) => {
  const speeds = [0.5, 1, 2, 4];
  const isAtStart = currentStepIndex <= 0;
  const isAtEnd = currentStepIndex >= totalSteps - 1;
  const isRunning = status === 'running';
  const currentStepStatus = currentStepRecord ? getStepStatus(currentStepRecord) : 'success';

  // Progress bar fill (0-100)
  const progressPct =
    totalSteps > 1 ? Math.min(100, (currentStepIndex / (totalSteps - 1)) * 100) : 0;

  return (
    <div className="relative z-20 w-full select-none border-t border-line bg-panel pb-[env(safe-area-inset-bottom)]">
      {/* Thin step progress line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-transparent">
        <div
          className="h-px bg-accent transition-[width] duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="flex flex-col items-stretch justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3 md:flex-row md:items-center">
        {/* Left: step summary */}
        <div className="flex min-w-0 items-start gap-2.5 md:max-w-[340px] lg:max-w-[420px]">
          <div
            className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 mt-px ${
              currentStepRecord && currentStepStatus === 'failed'
                ? 'border-[#f2c2be] bg-danger-soft'
                : currentStepRecord && currentStepStatus === 'warning'
                ? 'border-[#ecd3a1] bg-warn-soft'
                : 'border-line bg-subtle'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                currentStepRecord && currentStepStatus === 'failed'
                  ? 'bg-danger'
                  : currentStepRecord && currentStepStatus === 'warning'
                  ? 'bg-warn'
                  : 'bg-accent'
              }`}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {currentStepRecord && currentStepStatus === 'failed' && (
                <AlertCircle className="w-3.5 h-3.5 text-danger shrink-0" />
              )}
              {currentStepRecord && currentStepStatus === 'warning' && (
                <AlertTriangle className="w-3.5 h-3.5 text-warn shrink-0" />
              )}
              <span
                className={`text-[12.5px] font-medium truncate ${
                  currentStepRecord && currentStepStatus === 'failed' ? 'text-danger' : 'text-ink'
                }`}
              >
                {currentStepRecord ? currentStepRecord.summary : 'Ready to simulate'}
              </span>
              {currentStepRecord?.branchTaken && (
                <span className="ds-badge ds-badge-accent shrink-0">
                  {branchLabelText(currentStepRecord.branchTaken)}
                </span>
              )}
            </div>
            <p
              className={`text-[11.5px] truncate mt-0.5 ${
                currentStepRecord && currentStepStatus === 'failed' ? 'text-danger/80' : 'text-muted'
              }`}
            >
              {currentStepRecord
                ? currentStepRecord.detail
                : 'Press step or play to trace data through the model.'}
            </p>
          </div>
        </div>

        {/* Center: controls */}
        <div className="flex shrink-0 flex-wrap items-center gap-1 sm:gap-1.5">
          <button
            title="Reset to first step"
            onClick={onReset}
            className="ds-icon-btn"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            title="Step back (left arrow)"
            onClick={onStepBack}
            disabled={isAtStart || isRunning}
            className="ds-icon-btn"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {isRunning ? (
            <button onClick={onPause} className="ds-btn ds-btn-primary" data-tour="play">
              <Pause className="w-3.5 h-3.5 fill-current" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              onClick={onPlay}
              disabled={isAtEnd && totalSteps > 0}
              className="ds-btn ds-btn-accent"
              data-tour="play"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isAtEnd && totalSteps > 0 ? 'Completed' : 'Play'}</span>
            </button>
          )}

          <button
            title="Step forward (right arrow)"
            onClick={onStepForward}
            disabled={isAtEnd || isRunning}
            className="ds-icon-btn"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <div className="ml-1.5 h-8 px-2.5 rounded-md border border-line bg-subtle flex items-center font-mono text-[11.5px] text-muted tabular-nums">
            {totalSteps > 0 ? currentStepIndex + 1 : 0} / {totalSteps}
          </div>

          {isRecording ? (
            <div className="ml-1.5 flex flex-wrap items-center gap-2 rounded-md border border-[#f2c2be] bg-danger-soft px-2.5 h-8 font-mono text-[11.5px] text-danger">
              <span className="h-2 w-2 rounded-full bg-danger" />
              <span>REC {recordingProgress ? `${Math.floor(recordingProgress.elapsedSeconds)}s` : '0s'}</span>
              <span className="text-danger/70">
                step {recordingProgress ? recordingProgress.currentStep + 1 : 1}/{totalSteps}
              </span>
              {onStopRecording && (
                <button
                  onClick={onStopRecording}
                  className="ml-1 h-6 rounded bg-danger px-2 font-sans text-[11px] font-medium text-white transition-colors hover:bg-[#a91d14]"
                >
                  Stop & save
                </button>
              )}
            </div>
          ) : onStartRecording ? (
            <button
              title="Record the run to 1080p video"
              onClick={onStartRecording}
              className="ds-btn ds-btn-sm ml-1.5"
            >
              <span className="w-2 h-2 rounded-full bg-danger/80" />
              <span>Record</span>
            </button>
          ) : null}
        </div>

        {/* Right: speed */}
        <div className="flex shrink-0 items-center justify-between gap-2 md:justify-start">
          <span className="text-[11.5px] text-muted flex items-center gap-1">
            <Gauge className="w-3.5 h-3.5 text-faint" />
            <span>Speed</span>
          </span>
          <div className="ds-tabs">
            {speeds.map((s) => (
              <button
                key={s}
                onClick={() => onChangeSpeed(s)}
                data-active={speedMultiplier === s}
                className="ds-tab px-2 font-mono text-[11px]"
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
