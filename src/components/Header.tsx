import React, { useState } from 'react';
import {
  FileJson,
  RotateCcw,
  Share2,
  Video,
  Lock,
  Unlock,
  GitFork,
  LogIn,
  FolderOpen,
  BookOpen,
  Users,
  Sparkles,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { UserMenu } from './UserMenu';
import { Scene } from '../types/flow';
import { TEMPLATES } from '../data/defaultTemplates';
import { useAuthStore } from '../store/useAuthStore';
import { useSimulationsStore } from '../store/useSimulationsStore';

interface HeaderProps {
  currentSceneId: string;
  scene: Scene;
  canModify: boolean;
  onSelectScene: (sceneId: string) => void;
  onOpenJsonModal: () => void;
  onOpenAiGenerateModal?: () => void;
  onOpenShareModal: () => void;
  onOpenSimulationsManager?: () => void;
  onStartRecording?: () => void;
  isRecording?: boolean;
  onResetScene: () => void;
  onNewBlankScene: () => void;
  onRenameScene?: (title: string) => void;
  onForkScene?: () => void;
  onNavigateLanding?: () => void;
  onNavigateDocs?: () => void;
  onNavigateAbout?: () => void;
  onOpenAuthModal?: (mode?: 'signin' | 'signup') => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentSceneId,
  scene,
  canModify,
  onSelectScene,
  onOpenJsonModal,
  onOpenAiGenerateModal,
  onOpenShareModal,
  onOpenSimulationsManager,
  onStartRecording,
  isRecording = false,
  onResetScene,
  onNewBlankScene,
  onRenameScene,
  onForkScene,
  onNavigateLanding,
  onNavigateDocs,
  onNavigateAbout,
  onOpenAuthModal,
}) => {
  const { currentUser, isAuthenticated } = useAuthStore();
  const { getUserSimulations } = useSimulationsStore();

  const userSimulations = currentUser ? getUserSimulations(currentUser.id) : [];

  // An imported or unsaved model is not in the list. Add it, so the select shows
  // its own title instead of the first model in the list.
  const isCurrentInList =
    userSimulations.some((s) => s.id === currentSceneId) ||
    TEMPLATES.some((t) => t.id === currentSceneId);

  const [isRenaming, setIsRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');

  const startRename = () => {
    setTitleDraft(scene.title);
    setIsRenaming(true);
  };

  const cancelRename = () => {
    setIsRenaming(false);
  };

  const commitRename = () => {
    const nextTitle = titleDraft.trim();
    setIsRenaming(false);
    if (!nextTitle || nextTitle === scene.title || !onRenameScene) return;
    onRenameScene(nextTitle);
  };

  return (
    <header className="h-12 bg-panel border-b border-line px-3 sm:px-4 flex items-center justify-between gap-3 select-none shrink-0 z-30">
      {/* Zone 1: Branding & Mode */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          onClick={onNavigateLanding}
          title="Return to Janut Simulator home"
          className="flex items-center gap-2 pl-1 pr-2 h-8 rounded-md hover:bg-inset transition-colors text-left shrink-0"
        >
          <span className="w-5 h-5 rounded-[5px] bg-ink text-white flex items-center justify-center shrink-0">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <rect x="1" y="1.5" width="4" height="4" rx="0.75" fill="currentColor" />
              <rect x="7" y="1.5" width="4" height="4" rx="0.75" stroke="currentColor" strokeWidth="1.1" />
              <rect x="4" y="7" width="4" height="3.5" rx="0.75" stroke="currentColor" strokeWidth="1.1" />
            </svg>
          </span>
          <span className="text-[13px] font-semibold tracking-tight text-ink">Janut</span>
          <span className="hidden sm:inline text-[13px] text-faint">Simulator</span>
        </button>

        {!canModify ? (
          <div className="hidden lg:flex items-center gap-1.5 px-2 h-6 rounded-md bg-warn-soft border border-[#ecd3a1] text-[11px] font-medium text-warn">
            <Lock className="w-3 h-3 shrink-0" />
            <span>Read-only</span>
          </div>
        ) : (
          <div className="hidden lg:flex items-center gap-1.5 px-2 h-6 rounded-md bg-ok-soft border border-[#b7e2cc] text-[11px] font-medium text-ok">
            <Unlock className="w-3 h-3 shrink-0" />
            <span>Editing</span>
          </div>
        )}
      </div>

      {/* Zone 2: Model Selector */}
      <nav className="flex items-center gap-2 min-w-0">
        {isRenaming ? (
          <div className="flex items-center h-8 pl-2 pr-1 bg-panel border border-accent rounded-md min-w-0">
            <label className="text-[11px] font-medium text-faint pr-1.5 hidden md:inline shrink-0">
              Title
            </label>
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitRename();
                }
                if (e.key === 'Escape') {
                  e.preventDefault();
                  cancelRename();
                }
              }}
              maxLength={120}
              aria-label="Simulation title"
              className="bg-transparent text-[12px] font-medium text-ink h-full w-[150px] sm:w-[220px] focus:outline-none"
            />
            <button onClick={commitRename} className="ds-icon-btn w-6 h-6 shrink-0" title="Save title">
              <Check className="w-3.5 h-3.5" />
            </button>
            <button onClick={cancelRename} className="ds-icon-btn w-6 h-6 shrink-0" title="Cancel">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
        <>
        <div className="flex items-center h-8 pl-2.5 pr-1 bg-panel border border-line rounded-md min-w-0">
          <label className="text-[11px] font-medium text-faint pr-1.5 hidden md:inline shrink-0">
            Model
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
            className="bg-transparent text-[12px] font-medium text-ink pr-1 h-full focus:outline-none cursor-pointer max-w-[130px] sm:max-w-[210px] truncate"
          >
            {!isCurrentInList && (
              <option value={currentSceneId}>{scene.title}</option>
            )}
            {userSimulations.length > 0 && (
              <optgroup label="My saved simulations">
                {userSimulations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="Preset architectures">
              {TEMPLATES.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.title}
                </option>
              ))}
            </optgroup>
            <optgroup label="Custom & management">
              <option value="blank">+ Blank flowchart canvas</option>
              <option value="__manage_simulations__">Manage & delete simulations…</option>
            </optgroup>
          </select>
        </div>

        {canModify && onRenameScene && (
          <button
            onClick={startRename}
            title="Rename this simulation"
            className="ds-icon-btn w-8 h-8 shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}
        </>
        )}

        {onOpenSimulationsManager && (
          <button
            onClick={onOpenSimulationsManager}
            title="View and manage your simulations library"
            className="ds-btn ds-btn-sm hidden md:inline-flex"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Library</span>
            {userSimulations.length > 0 && (
              <span className="ml-0.5 text-[11px] font-mono text-faint">{userSimulations.length}</span>
            )}
          </button>
        )}

        {!canModify && onForkScene && (
          <button
            onClick={onForkScene}
            title="Fork this simulation to make your own editable copy"
            className="ds-btn ds-btn-sm"
          >
            <GitFork className="w-3.5 h-3.5" />
            <span>Fork to edit</span>
          </button>
        )}
      </nav>

      {/* Zone 3: Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={onResetScene}
          title="Reset flowchart simulation"
          className="ds-btn ds-btn-ghost ds-btn-sm"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Reset</span>
        </button>

        <button
          onClick={onOpenShareModal}
          title="Share this simulation"
          className="ds-btn ds-btn-sm"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Share</span>
        </button>

        {onStartRecording && (
          <button
            onClick={onStartRecording}
            disabled={isRecording}
            title="Record animation to video"
            className="ds-btn ds-btn-sm"
          >
            <span className={`w-2 h-2 rounded-full ${isRecording ? 'bg-danger' : 'bg-danger/70'}`} />
            <Video className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{isRecording ? 'Recording…' : 'Record'}</span>
          </button>
        )}

        <button
          onClick={onOpenJsonModal}
          className="ds-btn ds-btn-primary ds-btn-sm hidden sm:inline-flex"
        >
          <FileJson className="w-3.5 h-3.5" />
          <span>JSON</span>
        </button>

        {onOpenAiGenerateModal && (
          <button
            onClick={onOpenAiGenerateModal}
            className="ds-btn ds-btn-sm hidden sm:inline-flex"
            title="Generate a simulation with AI"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI</span>
          </button>
        )}

        {onNavigateDocs && (
          <button
            onClick={onNavigateDocs}
            title="Open documentation and user guide"
            className="ds-btn ds-btn-ghost ds-btn-sm"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Docs</span>
          </button>
        )}

        {isAuthenticated && currentUser ? (
          <div className="pl-2 ml-1 border-l border-line">
            <UserMenu compact />
          </div>
        ) : onOpenAuthModal ? (
          <button
            onClick={() => onOpenAuthModal('signin')}
            className="ds-btn ds-btn-sm"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign in</span>
          </button>
        ) : null}
      </div>
    </header>
  );
};
