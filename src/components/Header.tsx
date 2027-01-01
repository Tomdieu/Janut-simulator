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
  Sparkles,
  Pencil,
  Check,
  X,
  MoreHorizontal,
  PanelRight,
} from 'lucide-react';
import { UserMenu } from './UserMenu';
import { Scene } from '../types/flow';
import { TEMPLATES } from '../data/defaultTemplates';
import { useAuthStore } from '../store/useAuthStore';
import { useSimulationsStore } from '../store/useSimulationsStore';
import { SidebarTrigger } from './ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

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
  onOpenInspector?: () => void;
  inspectorHasSelection?: boolean;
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
  onOpenInspector,
  inspectorHasSelection = false,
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

  const renderModelSelector = () =>
    isRenaming ? (
      <div className="flex h-8 min-w-0 flex-1 items-center rounded-md border border-accent bg-panel pl-2 pr-1 md:w-auto md:flex-none">
        <label className="hidden shrink-0 pr-1.5 text-[11px] font-medium text-faint md:inline">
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
          className="h-full min-w-0 flex-1 bg-transparent text-[12px] font-medium text-ink focus:outline-none md:w-[220px] md:flex-none"
        />
        <button
          onClick={commitRename}
          className="ds-icon-btn h-6 w-6 shrink-0"
          title="Save title"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={cancelRename}
          className="ds-icon-btn h-6 w-6 shrink-0"
          title="Cancel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    ) : (
      <div className="flex h-8 min-w-0 flex-1 items-center rounded-md border border-line bg-panel pl-2.5 pr-1 md:flex-none">
        <label className="hidden shrink-0 pr-1.5 text-[11px] font-medium text-faint md:inline">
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
          className="h-full min-w-0 flex-1 cursor-pointer truncate bg-transparent pr-1 text-[12px] font-medium text-ink focus:outline-none md:max-w-[210px] md:flex-none"
        >
          {!isCurrentInList && <option value={currentSceneId}>{scene.title}</option>}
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
    );

  return (
    <header className="z-30 shrink-0 select-none border-b border-line bg-panel">
      <div className="flex h-12 items-center gap-1.5 px-2 sm:gap-2 sm:px-3 md:px-4">
        <SidebarTrigger
          data-tour="palette-trigger"
          aria-label="Toggle block palette"
          className="size-8 shrink-0 text-muted-foreground hover:bg-inset hover:text-ink md:hidden"
        />

        {/* Zone 1: Branding & Mode */}
        <div className="flex min-w-0 shrink-0 items-center gap-2.5">
          <button
            onClick={onNavigateLanding}
            title="Return to Janut Simulator home"
            className="flex h-8 items-center gap-2 rounded-md pl-0.5 pr-1.5 text-left transition-colors hover:bg-inset"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-ink text-white">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <rect x="1" y="1.5" width="4" height="4" rx="0.75" fill="currentColor" />
                <rect
                  x="7"
                  y="1.5"
                  width="4"
                  height="4"
                  rx="0.75"
                  stroke="currentColor"
                  strokeWidth="1.1"
                />
                <rect
                  x="4"
                  y="7"
                  width="4"
                  height="3.5"
                  rx="0.75"
                  stroke="currentColor"
                  strokeWidth="1.1"
                />
              </svg>
            </span>
            <span className="text-[13px] font-semibold tracking-tight text-ink">Janut</span>
            <span className="hidden text-[13px] text-faint lg:inline">Simulator</span>
          </button>

          {!canModify ? (
            <div className="hidden items-center gap-1.5 rounded-md border border-[#ecd3a1] bg-warn-soft px-2 h-6 text-[11px] font-medium text-warn lg:flex">
              <Lock className="h-3 w-3 shrink-0" />
              <span>Read-only</span>
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 rounded-md border border-[#b7e2cc] bg-ok-soft px-2 h-6 text-[11px] font-medium text-ok lg:flex">
              <Unlock className="h-3 w-3 shrink-0" />
              <span>Editing</span>
            </div>
          )}
        </div>

        {/* Zone 2: Model Selector (desktop/tablet) */}
        <nav className="hidden min-w-0 flex-1 items-center gap-2 md:flex">
          {renderModelSelector()}

          {canModify && onRenameScene && !isRenaming && (
            <button
              onClick={startRename}
              title="Rename this simulation"
              className="ds-icon-btn h-8 w-8 shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}

          {onOpenSimulationsManager && (
            <button
              onClick={onOpenSimulationsManager}
              title="View and manage your simulations library"
              className="ds-btn ds-btn-sm hidden lg:inline-flex"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Library</span>
              {userSimulations.length > 0 && (
                <span className="ml-0.5 font-mono text-[11px] text-faint">
                  {userSimulations.length}
                </span>
              )}
            </button>
          )}

          {!canModify && onForkScene && (
            <button
              onClick={onForkScene}
              title="Fork this simulation to make your own editable copy"
              className="ds-btn ds-btn-sm hidden lg:inline-flex"
            >
              <GitFork className="w-3.5 h-3.5" />
              <span>Fork to edit</span>
            </button>
          )}
        </nav>

        {/* Mobile spacer */}
        <div className="min-w-0 flex-1 md:hidden" />

        {/* Zone 3: Actions */}
        <div className="flex shrink-0 items-center gap-1">
          {onOpenInspector && (
            <button
              type="button"
              onClick={onOpenInspector}
              title="Open inspector"
              aria-label="Open inspector"
              data-tour="inspector-trigger"
              className="ds-icon-btn relative h-8 w-8 lg:hidden"
            >
              <PanelRight className="h-4 w-4" />
              {inspectorHasSelection && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent" />
              )}
            </button>
          )}

          <div className="hidden items-center gap-1.5 md:flex">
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
              <span className="hidden lg:inline">Share</span>
            </button>

            {onStartRecording && (
              <button
                onClick={onStartRecording}
                disabled={isRecording}
                title="Record animation to video"
                className="ds-btn ds-btn-sm"
              >
                <span
                  className={`h-2 w-2 rounded-full ${isRecording ? 'bg-danger' : 'bg-danger/70'}`}
                />
                <Video className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">
                  {isRecording ? 'Recording…' : 'Record'}
                </span>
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

            {onNavigateAbout && (
              <button
                onClick={onNavigateAbout}
                title="About Janut Simulator"
                className="ds-btn ds-btn-ghost ds-btn-sm hidden xl:inline-flex"
              >
                <span>About</span>
              </button>
            )}
          </div>

          {isAuthenticated && currentUser ? (
            <div className="ml-0.5 border-l border-line pl-2">
              <UserMenu compact />
            </div>
          ) : onOpenAuthModal ? (
            <button
              onClick={() => onOpenAuthModal('signin')}
              className="ds-btn ds-btn-sm px-2 sm:px-3"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign in</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Mobile model row + actions */}
      <div className="flex items-center gap-1.5 px-2 pb-2 md:hidden">
        {renderModelSelector()}

        {canModify && onRenameScene && !isRenaming && (
          <button
            onClick={startRename}
            title="Rename this simulation"
            aria-label="Rename this simulation"
            className="ds-icon-btn h-8 w-8 shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          onClick={onOpenShareModal}
          title="Share this simulation"
          aria-label="Share this simulation"
          className="ds-icon-btn h-8 w-8 shrink-0"
        >
          <Share2 className="w-3.5 h-3.5" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="ds-icon-btn h-8 w-8 shrink-0"
                aria-label="More simulator actions"
                title="More actions"
              />
            }
          >
            <MoreHorizontal className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Workspace actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onResetScene}>
                <RotateCcw />
                Reset model
              </DropdownMenuItem>
              {onStartRecording && (
                <DropdownMenuItem disabled={isRecording} onClick={onStartRecording}>
                  <Video />
                  {isRecording ? 'Recording…' : 'Record video'}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={onOpenJsonModal}>
                <FileJson />
                Import / export JSON
              </DropdownMenuItem>
              {onOpenAiGenerateModal && (
                <DropdownMenuItem onClick={onOpenAiGenerateModal}>
                  <Sparkles />
                  Generate with AI
                </DropdownMenuItem>
              )}
              {onOpenSimulationsManager && (
                <DropdownMenuItem onClick={onOpenSimulationsManager}>
                  <FolderOpen />
                  Saved library
                  {userSimulations.length > 0 && (
                    <span className="ml-auto font-mono text-[11px] text-faint">
                      {userSimulations.length}
                    </span>
                  )}
                </DropdownMenuItem>
              )}
              {!canModify && onForkScene && (
                <DropdownMenuItem onClick={onForkScene}>
                  <GitFork />
                  Fork to edit
                </DropdownMenuItem>
              )}
              {onNavigateDocs && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={onNavigateDocs}>
                    <BookOpen />
                    Documentation
                  </DropdownMenuItem>
                </>
              )}
              {onNavigateAbout && (
                <DropdownMenuItem onClick={onNavigateAbout}>
                  About Janut Simulator
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
