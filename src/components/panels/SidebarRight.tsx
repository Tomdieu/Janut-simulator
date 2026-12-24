import React, { useMemo, useState } from 'react';
import {
  Scene,
  FlowNode,
  FlowEdge,
  SimulationStepRecord,
  StateBoundaries,
  VariableDeclaration,
  VariableValue,
} from '../../types/flow';
import { SimulationCompiler } from '../../engine/simulationEngine';
import { EntityStatePanel } from './EntityStatePanel';
import { ExecutionTracePanel } from './ExecutionTracePanel';
import { NodeInspectorPanel } from './NodeInspectorPanel';
import { EdgeInspectorPanel } from './EdgeInspectorPanel';
import { InvariantsPanel } from './InvariantsPanel';
import { collectAvailableVariables } from './VariableChips';

interface SidebarRightProps {
  scene: Scene;
  selectedNode: FlowNode | null;
  selectedEdge?: FlowEdge | null;
  liveEntitiesState: Record<string, Record<string, any>>;
  liveVariables?: Record<string, VariableValue>;
  stepRecords: SimulationStepRecord[];
  currentStepIndex: number;
  activeNodeId: string | null;
  canModify?: boolean;
  onForkScene?: () => void;
  onSelectNode: (id: string | null) => void;
  onUpdateNode: (updated: FlowNode) => void;
  onDeleteNode: (id: string) => void;
  onUpdateEdge?: (updated: FlowEdge) => void;
  onDeleteEdge?: (id: string) => void;
  onUpdateSceneVariables?: (next: VariableDeclaration[]) => void;
  onUpdateInvariants?: (next: NonNullable<Scene['invariants']>) => void;
  onUpdateStateBoundaries?: (next: StateBoundaries) => void;
  onSelectStep: (stepIndex: number) => void;
}

export const SidebarRight: React.FC<SidebarRightProps> = ({
  scene,
  selectedNode,
  selectedEdge = null,
  liveEntitiesState,
  liveVariables = {},
  stepRecords,
  currentStepIndex,
  activeNodeId,
  canModify = true,
  onForkScene,
  onSelectNode,
  onUpdateNode,
  onDeleteNode,
  onUpdateEdge,
  onDeleteEdge,
  onUpdateSceneVariables,
  onUpdateInvariants,
  onUpdateStateBoundaries,
  onSelectStep,
}) => {
  const [activeTab, setActiveTab] = useState<'entities' | 'trace' | 'invariants'>('entities');
  const validationIssues = useMemo(() => SimulationCompiler.validateScene(scene), [scene]);
  const availableVariables = useMemo(() => collectAvailableVariables(scene), [scene]);

  const entityNodes = scene.nodes.filter((n) => n.type === 'entity' || n.type === 'data_store');

  const tabs: Array<{ id: 'entities' | 'trace' | 'invariants'; label: string; count?: number }> = [
    { id: 'entities', label: 'State', count: entityNodes.length },
    { id: 'trace', label: 'Trace', count: stepRecords.length },
    { id: 'invariants', label: 'Asserts' },
  ];

  return (
    <aside className="w-80 border-l border-line bg-panel flex flex-col shrink-0 select-none overflow-hidden">
      {selectedNode ? (
        <div className="flex-1 overflow-y-auto">
          <NodeInspectorPanel
            node={selectedNode}
            swimlanes={scene.swimlanes}
            availableVariables={availableVariables}
            canModify={canModify}
            onForkScene={onForkScene}
            onUpdateNode={onUpdateNode}
            onDeleteNode={onDeleteNode}
            onClose={() => onSelectNode(null)}
          />
        </div>
      ) : selectedEdge ? (
        <div className="flex-1 overflow-y-auto">
          <EdgeInspectorPanel
            edge={selectedEdge}
            sourceNode={scene.nodes.find((n) => n.id === selectedEdge.sourceNodeId)}
            targetNode={scene.nodes.find((n) => n.id === selectedEdge.targetNodeId)}
            availableVariables={availableVariables}
            canModify={canModify}
            onForkScene={onForkScene}
            onUpdateEdge={(updated) => onUpdateEdge?.(updated)}
            onDeleteEdge={(id) => onDeleteEdge?.(id)}
            onClose={() => onSelectNode(null)}
          />
        </div>
      ) : (
        <>
          {/* Underline tabs */}
          <div className="flex items-stretch border-b border-line px-2 shrink-0 h-10">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-3 text-[12.5px] font-medium transition-colors ${
                  activeTab === tab.id ? 'text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {tab.label}
                  {tab.count !== undefined && (
                    <span className="font-mono text-[11px] text-faint">{tab.count}</span>
                  )}
                </span>
                {activeTab === tab.id && (
                  <span className="absolute left-2 right-2 -bottom-px h-[2px] bg-ink rounded-full" />
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {activeTab === 'entities' && (
              <EntityStatePanel
                entityNodes={entityNodes}
                liveEntitiesState={liveEntitiesState}
                sceneVariables={scene.variables}
                liveVariables={liveVariables}
                canModify={canModify}
                onUpdateSceneVariables={onUpdateSceneVariables}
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
                liveVariables={liveVariables}
                availableVariables={availableVariables}
                currentStepIndex={currentStepIndex}
                totalSteps={stepRecords.length}
                validationIssues={validationIssues}
                canModify={canModify}
                onUpdateInvariants={onUpdateInvariants}
                onUpdateStateBoundaries={onUpdateStateBoundaries}
                onSelectNode={onSelectNode}
              />
            )}
          </div>
        </>
      )}
    </aside>
  );
};
