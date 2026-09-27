import React from 'react';
import {
  FileJson,
  RotateCcw,
  GitBranch,
  Layers,
  Share2,
  Video,
  Lock,
  Unlock,
  GitFork,
  User,
  LogIn,
  LogOut,
  FolderOpen,
  BookOpen,
} from 'lucide-react';
import { TEMPLATES } from '../data/defaultTemplates';
import { Scene } from '../types/flow';
import { useAuthStore } from '../store/useAuthStore';
import { useSimulationsStore } from '../store/useSimulationsStore';

interface HeaderProps {
  currentSceneId: string;
  scene: Scene;
  canModify: boolean;
  onSelectScene: (sceneId: string) => void;
  onOpenJsonModal: () => void;
  onOpenShareModal: () => void;
  onOpenSimulationsManager?: () => void;
  onStartRecording?: () => void;
  isRecording?: boolean;
  onResetScene: () => void;
  onNewBlankScene: () => void;
  onForkScene?: () => void;
  onNavigateLanding?: () => void;
  onNavigateDocs?: () => void;
  onOpenAuthModal?: (mode?: 'signin' | 'signup') => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentSceneId,
  scene,
  canModify,
  onSelectScene,
  onOpenJsonModal,
  onOpenShareModal,
  onOpenSimulationsManager,
  onStartRecording,
  isRecording = false,
  onResetScene,
  onNewBlankScene,
  onForkScene,
  onNavigateLanding,
  onNavigateDocs,
  onOpenAuthModal,
}) => {
  const { currentUser, isAuthenticated, logout } = useAuthStore();
  const { getUserSimulations } = useSimulationsStore();

  const userSimulations = currentUser ? getUserSimulations(currentUser.id) : [];

  return (
    <header className="h-14 bg-slate-900 border-b border-slate-800 px-4 sm:px-6 flex items-center justify-between select-none shrink-0 z-30">
      {/* Zone 1: Branding & Home */}
      <div className="flex items-center gap-3">
        <button
          onClick={onNavigateLanding}
          title="Return to Janut Simulator Landing Page"
          className="flex items-center gap-2 px-2 py-1 -ml-1.5 rounded-lg hover:bg-slate-800/70 border border-transparent hover:border-slate-700/60 transition-all text-left group cursor-pointer"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse group-hover:scale-110 transition-transform shrink-0" />
          <span className="text-sm sm:text-base font-bold tracking-tight text-white group-hover:text-sky-300 transition-colors">
            Janut Simulator
          </span>
        </button>

        {/* Read-Only or Owner Badge */}
        {!canModify ? (
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-950/70 border border-amber-800/80 text-[11px] font-mono text-amber-300">
            <Lock className="w-3 h-3 text-amber-400" />
            <span>Read-Only View</span>
            {scene.ownerName && <span className="text-slate-400">({scene.ownerName})</span>}
          </div>
        ) : (
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/70 border border-emerald-800/80 text-[11px] font-mono text-emerald-300">
            <Unlock className="w-3 h-3 text-emerald-400" />
            <span>Owner Editing Mode</span>
          </div>
        )}
      </div>

      {/* Zone 2: Preset Architectures Selector */}
      <nav className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 p-1 bg-slate-950/70 border border-slate-800 rounded-lg">
          <label className="text-[11px] font-medium text-slate-400 pl-2 hidden sm:inline">
            Model:
          </label>
          <select
            value={currentSceneId}
            onChange={(e) => {
              const val = e.target.value;
              if (val === 'blank') {
                onNewBlankScene();
              } else if (val === '__manage_simulations__') {
                if (onOpenSimulationsManager) onOpenSimulationsManager();
              } else {
                onSelectScene(val);
              }
            }}
            className="bg-transparent text-xs font-semibold text-sky-300 px-2 py-1 focus:outline-none cursor-pointer max-w-[170px] sm:max-w-none truncate"
          >
            {userSimulations.length > 0 && (
              <optgroup label="My Saved Simulations">
                {userSimulations.map((s) => (
                  <option key={s.id} value={s.id} className="bg-slate-900 text-sky-200">
                    {s.title}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="Canonical Preset Architectures">
              <option value="gofundme-canonical" className="bg-slate-900 text-slate-200">
                GoFundMe: Loops, Escrow & Split
              </option>
              <option value="swimlane-order-fulfillment" className="bg-slate-900 text-slate-200">
                Swimlane: Customer / Platform / Warehouse
              </option>
              <option value="dfd-banking-system" className="bg-slate-900 text-slate-200">
                DFD: Bank Wire, Ledger D1 & Archive D2
              </option>
              <option value="system-cloud-architecture" className="bg-slate-900 text-slate-200">
                System: Cloud Gateway, Disk & Cache
              </option>
            </optgroup>
            <optgroup label="Custom & Management">
              <option value="blank" className="bg-slate-900 text-slate-200">
                + Blank Flowchart Canvas
              </option>
              <option value="__manage_simulations__" className="bg-slate-900 text-amber-300 font-bold">
                Manage & Delete Simulations...
              </option>
            </optgroup>
          </select>
        </div>

        {/* My Simulations Manager Button */}
        {onOpenSimulationsManager && (
          <button
            onClick={onOpenSimulationsManager}
            title="View & manage your simulations library"
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-medium text-xs rounded-lg border border-slate-700 transition-colors shadow-sm cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden md:inline">My Simulations</span>
            {userSimulations.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-sky-500 text-slate-950 font-bold">
                {userSimulations.length}
              </span>
            )}
          </button>
        )}

        {/* Fork button if in Read-Only Mode */}
        {!canModify && onForkScene && (
          <button
            onClick={onForkScene}
            title="Fork this simulation to make your own editable copy"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/15 hover:bg-indigo-500 text-indigo-300 hover:text-slate-950 font-semibold text-xs rounded-lg border border-indigo-500/30 transition-all shadow-sm"
          >
            <GitFork className="w-3.5 h-3.5" />
            <span>Fork to Edit</span>
          </button>
        )}
      </nav>

      {/* Zone 3: Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={onResetScene}
          title="Reset Flowchart Simulation"
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg border border-slate-700/60 transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Reset</span>
        </button>

        <button
          onClick={onOpenShareModal}
          title="Share this simulation"
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-sky-300 bg-sky-950/70 hover:bg-sky-900/80 border border-sky-800/80 rounded-lg transition-colors whitespace-nowrap shadow-sm hover:text-white"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Share</span>
        </button>

        {onStartRecording && (
          <button
            onClick={onStartRecording}
            disabled={isRecording}
            title="Record animation to video"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap shadow-sm ${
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
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors shadow-sm whitespace-nowrap cursor-pointer"
        >
          <FileJson className="w-3.5 h-3.5" />
          <span>JSON</span>
        </button>

        {onNavigateDocs && (
          <button
            onClick={onNavigateDocs}
            title="Open Documentation & User Guide"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden xl:inline">Docs</span>
          </button>
        )}

        {/* User Account / Auth Section */}
        {isAuthenticated && currentUser ? (
          <div className="flex items-center gap-2 pl-1 border-l border-slate-800 ml-1">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm"
              title={`${currentUser.name} (${currentUser.role})`}
              style={{ backgroundColor: currentUser.avatarColor }}
            >
              {currentUser.name[0]}
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : onOpenAuthModal ? (
          <button
            onClick={() => onOpenAuthModal('signin')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors border border-slate-700"
          >
            <LogIn className="w-3.5 h-3.5 text-sky-400" />
            <span>Sign In</span>
          </button>
        ) : null}
      </div>
    </header>
  );
};
