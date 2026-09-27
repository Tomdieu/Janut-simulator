import React from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  RotateCcw,
  Gauge,
  Sparkles,
  Info,
} from 'lucide-react';
import { SimulationStepRecord } from '../../types/flow';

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

  return (
    <div className="w-full bg-slate-900/95 border-t border-slate-800 backdrop-blur-md px-6 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4 select-none z-20">
      {/* Left: Step Explanation Banner */}
      <div className="flex items-center gap-3 min-w-0 max-w-xl">
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
            currentStepRecord?.nodeType === 'condition'
              ? 'bg-amber-950/60 border-amber-800 text-amber-400'
              : currentStepRecord?.nodeType === 'action'
              ? 'bg-emerald-950/60 border-emerald-800 text-emerald-400'
              : currentStepRecord?.nodeType === 'entity'
              ? 'bg-sky-950/60 border-sky-800 text-sky-400'
              : 'bg-violet-950/60 border-violet-800 text-violet-400'
          }`}
        >
          <Sparkles className="w-4 h-4" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-200 truncate">
              {currentStepRecord
                ? currentStepRecord.summary
                : 'Ready to simulate flow'}
            </span>
            {currentStepRecord?.branchTaken && (
              <span className="text-[10px] font-mono text-amber-300">
                Branch {currentStepRecord.branchTaken}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 truncate mt-0.5">
            {currentStepRecord
              ? currentStepRecord.detail
              : 'Press Step or Play to trace data and value flow across the system.'}
          </p>
        </div>
      </div>

      {/* Center: Playback Stepper Controls */}
      <div className="flex items-center gap-2">
        {/* Reset */}
        <button
          title="Reset to beginning"
          onClick={onReset}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Step Back */}
        <button
          title="Step Back (Left Arrow)"
          onClick={onStepBack}
          disabled={isAtStart || isRunning}
          className={`p-2 rounded-lg transition-colors ${
            isAtStart || isRunning
              ? 'text-slate-600 cursor-not-allowed'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          <SkipBack className="w-4 h-4" />
        </button>

        {/* Play / Pause Primary Action */}
        {isRunning ? (
          <button
            onClick={onPause}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg font-medium text-xs shadow-md shadow-amber-500/20 transition-colors"
          >
            <Pause className="w-4 h-4 fill-current" />
            <span>Pause</span>
          </button>
        ) : (
          <button
            onClick={onPlay}
            disabled={isAtEnd && totalSteps > 0}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-xs shadow-md transition-colors ${
              isAtEnd && totalSteps > 0
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{isAtEnd ? 'Completed' : 'Play Flow'}</span>
          </button>
        )}

        {/* Step Forward */}
        <button
          title="Step Forward (Right Arrow)"
          onClick={onStepForward}
          disabled={isAtEnd || isRunning}
          className={`p-2 rounded-lg transition-colors ${
            isAtEnd || isRunning
              ? 'text-slate-600 cursor-not-allowed'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          <SkipForward className="w-4 h-4" />
        </button>

        {/* Step Counter Indicator */}
        <div className="ml-2 px-2.5 py-1 rounded bg-slate-800/80 border border-slate-700/60 font-mono text-xs text-slate-300 tabular-nums">
          Step {totalSteps > 0 ? currentStepIndex + 1 : 0} / {totalSteps}
        </div>

        {/* Record Video Button / Active Recording Pill */}
        {isRecording ? (
          <div className="ml-3 flex items-center gap-2 px-3 py-1.5 bg-rose-950/90 border border-rose-600/80 rounded-lg text-rose-300 font-mono text-xs shadow-lg animate-pulse">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
            <span>REC {recordingProgress ? `${Math.floor(recordingProgress.elapsedSeconds)}s` : '0s'}</span>
            <span className="text-slate-400">| Step {recordingProgress ? recordingProgress.currentStep + 1 : 1}/{totalSteps}</span>
            {onStopRecording && (
              <button
                onClick={onStopRecording}
                className="ml-1.5 px-2.5 py-0.5 bg-rose-600 hover:bg-rose-500 text-white font-sans text-xs font-semibold rounded transition-colors shadow"
              >
                Stop & Save
              </button>
            )}
          </div>
        ) : onStartRecording ? (
          <button
            title="Record animation of this flow to Full HD video"
            onClick={onStartRecording}
            className="ml-3 flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/90 hover:bg-rose-950/60 border border-slate-700/80 hover:border-rose-700/60 text-slate-300 hover:text-rose-200 rounded-lg text-xs font-medium transition-colors shadow-sm"
          >
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            <span>Record Video</span>
          </button>
        ) : null}
      </div>

      {/* Right: Speed Multiplier Selector */}
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
          <Gauge className="w-3.5 h-3.5" />
          Speed
        </span>
        <div className="flex items-center bg-slate-800/80 p-0.5 rounded-lg border border-slate-700/60">
          {speeds.map((s) => (
            <button
              key={s}
              onClick={() => onChangeSpeed(s)}
              className={`px-2 py-1 text-[11px] font-mono rounded transition-colors ${
                speedMultiplier === s
                  ? 'bg-sky-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
