import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Plus,
  Trash2,
  Copy,
  Download,
  Play,
  Layers,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FolderOpen,
  Lock,
  Unlock,
  Tag,
  Share2,
  FileCode,
  Sparkles,
} from 'lucide-react';
import { Scene, FlowchartType } from '../../types/flow';
import { useSimulationsStore } from '../../store/useSimulationsStore';
import { useAuthStore } from '../../store/useAuthStore';
import { TEMPLATES } from '../../data/defaultTemplates';

interface SimulationsManagerModalProps {
  isOpen: boolean;
  activeSceneId?: string;
  onClose: () => void;
  onSelectSimulation: (scene: Scene) => void;
  onCreateNewSimulation?: (flowchartType?: FlowchartType) => void;
  onSimulationDeleted?: (deletedId: string) => void;
}

export const SimulationsManagerModal: React.FC<SimulationsManagerModalProps> = ({
  isOpen,
  activeSceneId,
  onClose,
  onSelectSimulation,
  onCreateNewSimulation,
  onSimulationDeleted,
}) => {
  const { currentUser, isAuthenticated } = useAuthStore();
  const {
    simulations,
    deleteSimulation,
    duplicateSimulation,
    createBlankSimulation,
  } = useSimulationsStore();

  const [activeTab, setActiveTab] = useState<'my' | 'all'>('my');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Clear notice after 3.5s
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 3500);
  };

  // Group and filter
  const mySimulations = useMemo(() => {
    if (!currentUser) return [];
    return simulations.filter((s) => s.ownerId === currentUser.id);
  }, [simulations, currentUser]);

  const allAvailableSimulations = useMemo(() => {
    // Combine templates and custom simulations with unique IDs
    const templateIds = new Set(TEMPLATES.map((t) => t.id));
    const customList = simulations.filter((s) => !templateIds.has(s.id));
    return [...TEMPLATES, ...customList];
  }, [simulations]);

  const displayedSimulations = useMemo(() => {
    const sourceList = activeTab === 'my' ? mySimulations : allAvailableSimulations;

    return sourceList.filter((sim) => {
      // Type filter
      if (selectedTypeFilter !== 'all' && sim.flowchartType !== selectedTypeFilter) {
        return false;
      }
      // Text query
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        sim.title.toLowerCase().includes(q) ||
        (sim.subtitle && sim.subtitle.toLowerCase().includes(q)) ||
        (sim.description && sim.description.toLowerCase().includes(q)) ||
        (sim.category && sim.category.toLowerCase().includes(q)) ||
        (sim.ownerName && sim.ownerName.toLowerCase().includes(q))
      );
    });
  }, [activeTab, mySimulations, allAvailableSimulations, selectedTypeFilter, searchQuery]);

  if (!isOpen) return null;

  const handleDelete = (sim: Scene) => {
    if (!currentUser) {
      showToast('You must be signed in to manage simulations.', 'error');
      return;
    }

    const result = deleteSimulation(sim.id, currentUser.id);
    if (result.success) {
      showToast(`Simulation "${sim.title}" has been deleted.`);
      setDeletingId(null);
      if (onSimulationDeleted) {
        onSimulationDeleted(sim.id);
      }
    } else {
      showToast(result.error || 'Failed to delete simulation.', 'error');
    }
  };

  const handleDuplicate = (sim: Scene) => {
    if (!currentUser) {
      showToast('Please sign in to duplicate simulations to your account.', 'error');
      return;
    }
    const cloned = duplicateSimulation(sim, currentUser);
    showToast(`Created duplicate: "${cloned.title}"`);
    setActiveTab('my');
  };

  const handleExportJson = (sim: Scene) => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(sim, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute('href', dataStr);
    dlAnchor.setAttribute('download', `${sim.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.json`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
    showToast(`Exported "${sim.title}" JSON configuration`);
  };

  const handleCreateBlank = () => {
    if (!currentUser) {
      showToast('Please sign in to create new custom simulations.', 'error');
      return;
    }
    const created = createBlankSimulation(currentUser, 'My New Flowchart Simulation', 'process');
    showToast(`Created new simulation "${created.title}"`);
    onSelectSimulation(created);
    onClose();
  };

  const getFlowchartTypeLabel = (type: FlowchartType) => {
    switch (type) {
      case 'swimlane':
        return 'Swimlane Diagram';
      case 'dfd':
        return 'Data Flow Diagram';
      case 'system':
        return 'System Flowchart';
      case 'process':
      default:
        return 'Process Flowchart';
    }
  };

  const getFlowchartTypeColor = (type: FlowchartType) => {
    switch (type) {
      case 'swimlane':
        return 'text-blue-400 bg-blue-950/60 border-blue-800/80';
      case 'dfd':
        return 'text-emerald-400 bg-emerald-950/60 border-emerald-800/80';
      case 'system':
        return 'text-purple-400 bg-purple-950/60 border-purple-800/80';
      case 'process':
      default:
        return 'text-sky-400 bg-sky-950/60 border-sky-800/80';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                Simulations Manager
                <span className="text-xs font-mono font-normal px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {activeTab === 'my' ? `${mySimulations.length} Saved` : `${allAvailableSimulations.length} Total`}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                View, launch, duplicate, or delete your custom flowchart simulation instances
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {currentUser && (
              <button
                onClick={handleCreateBlank}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Simulation</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {notification && (
          <div
            className={`px-6 py-2.5 text-xs flex items-center justify-between transition-all shrink-0 ${
              notification.type === 'success'
                ? 'bg-emerald-950/90 border-b border-emerald-800/80 text-emerald-200'
                : 'bg-rose-950/90 border-b border-rose-800/80 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-slate-400 hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Toolbar & Filters */}
        <div className="px-6 py-3 border-b border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Tabs */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800">
            <button
              onClick={() => setActiveTab('my')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'my'
                  ? 'bg-sky-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              My Simulations ({mySimulations.length})
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'all'
                  ? 'bg-sky-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Models ({allAvailableSimulations.length})
            </button>
          </div>

          {/* Search Bar & Type Filter */}
          <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[240px]">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search simulations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <select
              value={selectedTypeFilter}
              onChange={(e) => setSelectedTypeFilter(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-xs text-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500 cursor-pointer"
            >
              <option value="all">All Architectures</option>
              <option value="process">Process Flow</option>
              <option value="swimlane">Swimlanes</option>
              <option value="dfd">Data Flow (DFD)</option>
              <option value="system">System Flow</option>
            </select>
          </div>
        </div>

        {/* Simulations List Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
          {displayedSimulations.length === 0 ? (
            <div className="text-center py-12 px-4 rounded-xl border border-dashed border-slate-800">
              <FolderOpen className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-white mb-1">
                {activeTab === 'my'
                  ? mySimulations.length === 0
                    ? 'No Custom Simulations Saved Yet'
                    : 'No matching simulations found'
                  : 'No simulations match your filters'}
              </h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
                {activeTab === 'my'
                  ? mySimulations.length === 0
                    ? 'You can create a new blank flowchart simulation or fork an existing canonical example to save it to your account.'
                    : 'Try changing your search term or architecture filter.'
                  : 'Try selecting a different architecture or clearing the search query.'}
              </p>

              {activeTab === 'my' && (
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={handleCreateBlank}
                    className="flex items-center gap-1.5 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Blank Simulation</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('all')}
                    className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg transition-colors border border-slate-700 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-sky-400" />
                    <span>Browse All Examples</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            displayedSimulations.map((sim) => {
              const isOwner = currentUser && sim.ownerId === currentUser.id;
              const isLeadAdmin = currentUser?.id === 'user-ivan';
              const canDelete = isOwner || (isLeadAdmin && !sim.isPublicTemplate);
              const isActive = activeSceneId === sim.id;
              const isDeletingThis = deletingId === sim.id;

              return (
                <div
                  key={sim.id}
                  className={`p-4 rounded-xl border transition-all ${
                    isActive
                      ? 'bg-sky-950/20 border-sky-500/50 ring-1 ring-sky-500/30'
                      : 'bg-slate-950/50 hover:bg-slate-950/80 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  {/* Top row: Title, Type & Badges */}
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-white hover:text-sky-300 transition-colors">
                        {sim.title}
                      </h4>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/40">
                          Active Canvas
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded border ${getFlowchartTypeColor(
                          sim.flowchartType
                        )}`}
                      >
                        {getFlowchartTypeLabel(sim.flowchartType)}
                      </span>

                      {sim.isPublicTemplate ? (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800/70 text-amber-300 flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          <span>Canonical Preset</span>
                        </span>
                      ) : isOwner ? (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/70 text-emerald-300 flex items-center gap-1">
                          <Unlock className="w-2.5 h-2.5" />
                          <span>Your Simulation</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          By {sim.ownerName || 'Author'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Subtitle & Description */}
                  {sim.subtitle && (
                    <p className="text-xs font-medium text-slate-300 mb-1">{sim.subtitle}</p>
                  )}
                  {sim.description && (
                    <p className="text-xs text-slate-400 line-clamp-2 mb-3 leading-relaxed">
                      {sim.description}
                    </p>
                  )}

                  {/* Metadata Row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1 text-slate-300">
                        <Layers className="w-3.5 h-3.5 text-sky-400" />
                        <span>{sim.nodes?.length || 0} Nodes</span>
                      </span>
                      <span className="flex items-center gap-1 text-slate-300">
                        <Share2 className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{sim.edges?.length || 0} Connections</span>
                      </span>
                      {sim.invariants && sim.invariants.length > 0 && (
                        <span className="flex items-center gap-1 text-amber-300 hidden sm:flex">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          <span>{sim.invariants.length} Invariants</span>
                        </span>
                      )}
                    </div>

                    {/* Actions Toolbar */}
                    <div className="flex items-center gap-1.5 ml-auto">
                      <button
                        onClick={() => {
                          onSelectSimulation(sim);
                          onClose();
                        }}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          isActive
                            ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            : 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-sm'
                        }`}
                        title="Load into Simulation Canvas"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{isActive ? 'Current' : 'Open'}</span>
                      </button>

                      <button
                        onClick={() => handleDuplicate(sim)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                        title="Duplicate simulation"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleExportJson(sim)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                        title="Export JSON"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Button with Confirmation */}
                      {canDelete && (
                        <button
                          onClick={() => setDeletingId(isDeletingThis ? null : sim.id)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isDeletingThis
                              ? 'bg-rose-900/80 text-rose-200'
                              : 'text-slate-400 hover:text-rose-400 hover:bg-rose-950/40'
                          }`}
                          title="Delete simulation"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inline Delete Confirmation Confirmation Box */}
                  {isDeletingThis && (
                    <div className="mt-3 p-3 bg-rose-950/80 border border-rose-800/80 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in">
                      <div className="flex items-center gap-2 text-rose-200 text-xs">
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>
                          Are you sure you want to permanently delete <strong>"{sim.title}"</strong>?
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => setDeletingId(null)}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-medium transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleDelete(sim)}
                          className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-500 text-xs text-white font-bold transition-colors shadow-sm cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Info */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/90 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>
              All simulations & revisions are securely synchronized in browser localStorage.
            </span>
          </div>
          <div>
            Logged in as <strong className="text-white">{currentUser?.name || 'Guest User'}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};
