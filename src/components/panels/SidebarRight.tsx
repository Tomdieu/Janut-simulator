import React, { useState } from 'react';
import { Database, ListOrdered, ShieldCheck, Sliders } from 'lucide-react';
import { Scene, FlowNode, SimulationStepRecord } from '../../types/flow';
import { EntityStatePanel } from './EntityStatePanel';
import { ExecutionTracePanel } from './ExecutionTracePanel';
import { NodeInspectorPanel } from './NodeInspectorPanel';
import { InvariantsPanel } from './InvariantsPanel';

interface SidebarRightProps {
  scene: Scene;
  selectedNode: FlowNode | null;
  liveEntitiesState: Record<string, Record<string, any>>;
  stepRecords: SimulationStepRecord[];
  currentStepIndex: number;
  activeNodeId: string | null;
  canModify?: boolean;
  onForkScene?: () => void;
  onSelectNode: (id: string | null) => void;
  onUpdateNode: (updated: FlowNode) => void;
  onDeleteNode: (id: string) => void;
  onSelectStep: (stepIndex: number) => void;
}

export const SidebarRight: React.FC<SidebarRightProps> = ({
  scene,
  selectedNode,
  liveEntitiesState,
  stepRecords,
  currentStepIndex,
  activeNodeId,
  canModify = true,
  onForkScene,
  onSelectNode,
  onUpdateNode,
  onDeleteNode,
  onSelectStep,
}) => {
  const [activeTab, setActiveTab] = useState<'entities' | 'trace' | 'invariants'>(
    'entities'
  );

  const entityNodes = scene.nodes.filter((n) => n.type === 'entity' || n.type === 'data_store');

  return (
    <aside className="w-80 border-l border-slate-800 bg-slate-900/60 backdrop-blur-md flex flex-col shrink-0 select-none overflow-hidden">
      {/* If a node is selected, show NodeInspector directly with easy close */}
      {selectedNode ? (
        <div className="flex-1 overflow-y-auto">
          <NodeInspectorPanel
            node={selectedNode}
            swimlanes={scene.swimlanes}
            canModify={canModify}
            onForkScene={onForkScene}
            onUpdateNode={onUpdateNode}
            onDeleteNode={onDeleteNode}
            onClose={() => onSelectNode(null)}
          />
        </div>
      ) : (
        <>
          {/* Tab Navigation Controls */}
          <div className="flex items-center border-b border-slate-800 p-1.5 bg-slate-950/40">
            <button
              onClick={() => setActiveTab('entities')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                activeTab === 'entities'
                  ? 'bg-slate-800 text-sky-300 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>State ({entityNodes.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('trace')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                activeTab === 'trace'
                  ? 'bg-slate-800 text-sky-300 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>Trace ({stepRecords.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('invariants')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                activeTab === 'invariants'
                  ? 'bg-slate-800 text-sky-300 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Asserts</span>
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto">
            {activeTab === 'entities' && (
              <EntityStatePanel
                entityNodes={entityNodes}
                liveEntitiesState={liveEntitiesState}
                activeNodeId={activeNodeId}
                onSelectEntity={(id) => onSelectNode(id)}
              />
            )}

            {activeTab === 'trace' && (
              <ExecutionTracePanel
                stepRecords={stepRecords}
                currentStepIndex={currentStepIndex}
                onSelectStep={onSelectStep}
              />
            )}

            {activeTab === 'invariants' && (
              <InvariantsPanel
                scene={scene}
                liveEntitiesState={liveEntitiesState}
                currentStepIndex={currentStepIndex}
                totalSteps={stepRecords.length}
              />
            )}
          </div>
        </>
      )}
    </aside>
  );
};
