import React from 'react';
import { FileJson, RotateCcw, GitBranch, Layers, Share2, Video } from 'lucide-react';
import { TEMPLATES } from '../data/defaultTemplates';

interface HeaderProps {
  currentSceneId: string;
  onSelectScene: (sceneId: string) => void;
  onOpenJsonModal: () => void;
  onOpenShareModal: () => void;
  onStartRecording?: () => void;
  isRecording?: boolean;
  onResetScene: () => void;
  onNewBlankScene: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentSceneId,
  onSelectScene,
  onOpenJsonModal,
  onOpenShareModal,
  onStartRecording,
  isRecording = false,
  onResetScene,
  onNewBlankScene,
}) => {
  return (
    <header className="h-14 bg-slate-900 border-b border-slate-800 px-6 flex items-center justify-between select-none shrink-0 z-30">
      {/* Zone 1: Single text element wordmark */}
      <div className="flex items-center gap-3">
        <a href="/" className="text-base font-bold tracking-tight text-white flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse" />
          <span>Flow Simulator</span>
        </a>
      </div>

      {/* Zone 2: 4 Flowchart Architecture Presets */}
      <nav className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 p-1 bg-slate-950/70 border border-slate-800 rounded-lg">
          <label className="text-[11px] font-medium text-slate-400 pl-2 hidden sm:inline">
            Architecture:
          </label>
          <select
            value={currentSceneId}
            onChange={(e) => {
              if (e.target.value === 'blank') {
                onNewBlankScene();
              } else {
                onSelectScene(e.target.value);
              }
            }}
            className="bg-transparent text-xs font-semibold text-sky-300 px-2 py-1 focus:outline-none cursor-pointer"
          >
            <optgroup label="1. Standard Process Flowcharts">
              <option value="gofundme-canonical" className="bg-slate-900 text-slate-200">
                GoFundMe: Loops, Escrow & State Boundaries
              </option>
            </optgroup>
            <optgroup label="2. Cross-Functional Swimlanes">
              <option value="swimlane-order-fulfillment" className="bg-slate-900 text-slate-200">
                Swimlane: Customer / Platform / Warehouse
              </option>
            </optgroup>
            <optgroup label="3. Data Flow Diagrams (DFD)">
              <option value="dfd-banking-system" className="bg-slate-900 text-slate-200">
                DFD: Bank Wire, Ledger D1 & Archive D2
              </option>
            </optgroup>
            <optgroup label="4. System Flowcharts">
              <option value="system-cloud-architecture" className="bg-slate-900 text-slate-200">
                System: Cloud Gateway, Disk & Cache
              </option>
            </optgroup>
            <optgroup label="Custom Playground">
              <option value="blank" className="bg-slate-900 text-slate-200">
                Blank Flowchart Canvas
              </option>
            </optgroup>
          </select>
        </div>

        {/* Quick Tabs for high-resolution desktops */}
        <div className="hidden xl:flex items-center gap-1 p-1 bg-slate-950/70 border border-slate-800 rounded-lg text-xs font-medium">
          <button
            onClick={() => onSelectScene('gofundme-canonical')}
            className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
              currentSceneId === 'gofundme-canonical'
                ? 'bg-slate-800 text-sky-300 shadow-sm border border-slate-700/60'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Process Flow
          </button>
          <button
            onClick={() => onSelectScene('swimlane-order-fulfillment')}
            className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
              currentSceneId === 'swimlane-order-fulfillment'
                ? 'bg-slate-800 text-sky-300 shadow-sm border border-slate-700/60'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Swimlanes
          </button>
          <button
            onClick={() => onSelectScene('dfd-banking-system')}
            className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
              currentSceneId === 'dfd-banking-system'
                ? 'bg-slate-800 text-sky-300 shadow-sm border border-slate-700/60'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            DFD Model
          </button>
          <button
            onClick={() => onSelectScene('system-cloud-architecture')}
            className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
              currentSceneId === 'system-cloud-architecture'
                ? 'bg-slate-800 text-sky-300 shadow-sm border border-slate-700/60'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            System Flow
          </button>
        </div>
      </nav>

      {/* Zone 3: Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={onResetScene}
          title="Reset Flowchart Simulation"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg border border-slate-700/60 transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>

        <button
          onClick={onOpenShareModal}
          title="Share this simulation"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-300 bg-sky-950/70 hover:bg-sky-900/80 border border-sky-800/80 rounded-lg transition-colors whitespace-nowrap shadow-sm hover:text-white"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Share</span>
        </button>

        {onStartRecording && (
          <button
            onClick={onStartRecording}
            disabled={isRecording}
            title="Record animation to video"
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap shadow-sm ${
              isRecording
                ? 'bg-rose-950 text-rose-300 border-rose-600 animate-pulse'
                : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 hover:text-white border-rose-500/30'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            <Video className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{isRecording ? 'Recording...' : 'Record'}</span>
          </button>
        )}

        <button
          onClick={onOpenJsonModal}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors shadow-sm whitespace-nowrap"
        >
          <FileJson className="w-3.5 h-3.5" />
          <span>JSON</span>
        </button>
      </div>
    </header>
  );
};

