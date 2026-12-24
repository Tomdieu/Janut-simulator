import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Plus,
  Trash2,
  Copy,
  Download,
  Play,
  CheckCircle2,
  AlertTriangle,
  FolderOpen,
  Lock,
  Unlock,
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
  onSimulationDeleted,
}) => {
  const { currentUser } = useAuthStore();
  const { simulations, deleteSimulation, duplicateSimulation, createBlankSimulation } =
    useSimulationsStore();

  const [activeTab, setActiveTab] = useState<'my' | 'all'>('my');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 3500);
  };

  const mySimulations = useMemo(() => {
    if (!currentUser) return [];
    return simulations.filter((s) => s.ownerId === currentUser.id);
  }, [simulations, currentUser]);

  const allAvailableSimulations = useMemo(() => {
    const templateIds = new Set(TEMPLATES.map((t) => t.id));
    const customList = simulations.filter((s) => !templateIds.has(s.id));
    return [...TEMPLATES, ...customList];
  }, [simulations]);

  const displayedSimulations = useMemo(() => {
    const sourceList = activeTab === 'my' ? mySimulations : allAvailableSimulations;

    return sourceList.filter((sim) => {
      if (selectedTypeFilter !== 'all' && sim.flowchartType !== selectedTypeFilter) {
        return false;
      }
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
      showToast('Sign in to manage simulations.', 'error');
      return;
    }

    const result = deleteSimulation(sim.id, currentUser.id);
    if (result.success) {
      showToast(`Deleted "${sim.title}".`);
      setDeletingId(null);
      if (onSimulationDeleted) {
        onSimulationDeleted(sim.id);
      }
    } else {
      showToast(result.error || 'Could not delete the simulation.', 'error');
    }
  };

  const handleDuplicate = (sim: Scene) => {
    if (!currentUser) {
      showToast('Sign in to duplicate simulations.', 'error');
      return;
    }
    const cloned = duplicateSimulation(sim, currentUser);
    showToast(`Created duplicate: "${cloned.title}".`);
    setActiveTab('my');
  };

  const handleExportJson = (sim: Scene) => {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(sim, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute('href', dataStr);
    dlAnchor.setAttribute('download', `${sim.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.json`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
    showToast(`Exported "${sim.title}" as JSON.`);
  };

  const handleCreateBlank = () => {
    if (!currentUser) {
      showToast('Sign in to create a new simulation.', 'error');
      return;
    }
    const created = createBlankSimulation(currentUser, 'My New Flowchart Simulation', 'process');
    showToast(`Created "${created.title}".`);
    onSelectSimulation(created);
    onClose();
  };

  const getFlowchartTypeLabel = (type: FlowchartType) => {
    switch (type) {
      case 'swimlane':
        return 'Swimlane';
      case 'dfd':
        return 'Data flow';
      case 'system':
        return 'System';
      case 'process':
      default:
        return 'Process';
    }
  };

  return (
    <div className="ds-modal-backdrop">
      <div className="ds-modal max-w-[860px] h-[88vh] max-h-[720px]">
        {/* Header */}
        <div className="px-5 h-14 border-b border-line flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FolderOpen className="w-4 h-4 text-muted shrink-0" />
            <h2 className="text-[15px] font-semibold truncate">Simulations library</h2>
            <span className="ds-badge shrink-0">
              {activeTab === 'my' ? `${mySimulations.length} saved` : `${allAvailableSimulations.length} total`}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentUser && (
              <button onClick={handleCreateBlank} className="ds-btn ds-btn-primary ds-btn-sm">
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New simulation</span>
              </button>
            )}
            <button onClick={onClose} className="ds-icon-btn w-7 h-7" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Toast */}
        {notification && (
          <div
            className={`px-5 py-2 text-[12px] flex items-center justify-between gap-3 shrink-0 border-b ${
              notification.type === 'success'
                ? 'bg-ok-soft border-[#b7e2cc] text-ok'
                : 'bg-danger-soft border-[#f2c2be] text-danger'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              {notification.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">{notification.message}</span>
            </span>
            <button onClick={() => setNotification(null)} className="p-0.5 opacity-70 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Toolbar */}
        <div className="px-5 py-3 border-b border-line flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="ds-tabs">
            <button
              onClick={() => setActiveTab('my')}
              data-active={activeTab === 'my'}
              className="ds-tab"
            >
              My simulations
              <span className="font-mono text-[11px] text-faint">{mySimulations.length}</span>
            </button>
            <button
              onClick={() => setActiveTab('all')}
              data-active={activeTab === 'all'}
              className="ds-tab"
            >
              All models
              <span className="font-mono text-[11px] text-faint">{allAvailableSimulations.length}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[220px]">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-faint pointer-events-none" />
              <input
                type="text"
                placeholder="Search simulations"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="ds-input h-8 pl-8 text-[12px]"
              />
            </div>
            <select
              value={selectedTypeFilter}
              onChange={(e) => setSelectedTypeFilter(e.target.value)}
              className="ds-select h-8 w-auto text-[12px]"
            >
              <option value="all">All types</option>
              <option value="process">Process</option>
              <option value="swimlane">Swimlane</option>
              <option value="dfd">Data flow</option>
              <option value="system">System</option>
            </select>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {displayedSimulations.length === 0 ? (
            <div className="text-center py-16 px-6">
              <FolderOpen className="w-6 h-6 text-faint mx-auto mb-4" />
              <h3 className="text-[15px] font-semibold">
                {activeTab === 'my'
                  ? mySimulations.length === 0
                    ? 'No custom simulations yet'
                    : 'No matching simulations'
                  : 'No simulations match the filter'}
              </h3>
              <p className="text-[13px] text-muted max-w-[42ch] mx-auto mt-1.5">
                {activeTab === 'my'
                  ? mySimulations.length === 0
                    ? 'Create a blank canvas, or fork an example to own a copy.'
                    : 'Try another search term or type.'
                  : 'Try another type or clear the search.'}
              </p>

              {activeTab === 'my' && (
                <div className="flex items-center justify-center gap-2 mt-5">
                  <button onClick={handleCreateBlank} className="ds-btn ds-btn-primary ds-btn-sm">
                    <Plus className="w-3.5 h-3.5" />
                    <span>New simulation</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('all')}
                    className="ds-btn ds-btn-sm"
                  >
                    <span>Browse examples</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="divide-y divide-line">
              {displayedSimulations.map((sim) => {
                const isOwner = currentUser && sim.ownerId === currentUser.id;
                const isLeadAdmin = currentUser?.id === 'user-ivan';
                const canDelete = isOwner || (isLeadAdmin && !sim.isPublicTemplate);
                const isActive = activeSceneId === sim.id;
                const isDeletingThis = deletingId === sim.id;

                return (
                  <div
                    key={sim.id}
                    className={`px-5 py-4 transition-colors ${
                      isActive ? 'bg-accent-soft/50' : 'hover:bg-subtle'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <h4 className="text-[13.5px] font-medium truncate">{sim.title}</h4>
                        {isActive && <span className="ds-badge ds-badge-accent shrink-0">Active</span>}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="ds-badge">{getFlowchartTypeLabel(sim.flowchartType)}</span>
                        {sim.isPublicTemplate ? (
                          <span className="ds-badge">
                            <Lock className="w-2.5 h-2.5" />
                            <span>Preset</span>
                          </span>
                        ) : isOwner ? (
                          <span className="ds-badge ds-badge-ok">
                            <Unlock className="w-2.5 h-2.5" />
                            <span>Yours</span>
                          </span>
                        ) : (
                          <span className="ds-badge">By {sim.ownerName || 'Author'}</span>
                        )}
                      </div>
                    </div>

                    {sim.subtitle && (
                      <p className="text-[12.5px] text-ink/80 mt-1">{sim.subtitle}</p>
                    )}
                    {sim.description && (
                      <p className="text-[12.5px] text-muted line-clamp-2 mt-0.5 leading-relaxed">
                        {sim.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
                      <div className="flex items-center gap-3.5 text-[11.5px] font-mono text-muted">
                        <span>{sim.nodes?.length || 0} nodes</span>
                        <span>{sim.edges?.length || 0} edges</span>
                        {sim.invariants && sim.invariants.length > 0 && (
                          <span>{sim.invariants.length} invariants</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            onSelectSimulation(sim);
                            onClose();
                          }}
                          className={`ds-btn ds-btn-sm ${isActive ? '' : 'ds-btn-primary'}`}
                          title="Load into the canvas"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{isActive ? 'Current' : 'Open'}</span>
                        </button>
                        <button
                          onClick={() => handleDuplicate(sim)}
                          className="ds-icon-btn w-7 h-7"
                          title="Duplicate"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleExportJson(sim)}
                          className="ds-icon-btn w-7 h-7"
                          title="Export JSON"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        {canDelete && (
                          <button
                            onClick={() => setDeletingId(isDeletingThis ? null : sim.id)}
                            className={`ds-icon-btn w-7 h-7 hover:text-danger hover:bg-danger-soft ${
                              isDeletingThis ? 'text-danger bg-danger-soft' : ''
                            }`}
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isDeletingThis && (
                      <div className="mt-3 p-3 rounded-md bg-danger-soft border border-[#f2c2be] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-[12px] text-danger">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>
                            Delete <strong>“{sim.title}”</strong> from your library?
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button onClick={() => setDeletingId(null)} className="ds-btn ds-btn-sm">
                            Cancel
                          </button>
                          <button
                            onClick={() => handleDelete(sim)}
                            className="ds-btn ds-btn-danger ds-btn-sm"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-2.5 border-t border-line bg-subtle text-[11.5px] text-muted flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span>
            {currentUser
              ? 'Saved to your Supabase account.'
              : 'Saved in this browser only. Sign in to save to your account.'}
          </span>
          <span>
            Signed in as <strong className="text-ink font-medium">{currentUser?.name || 'Guest'}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};
