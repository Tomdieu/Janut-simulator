import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Scene,
  FlowNode,
  FlowEdge,
  SimulationStatus,
  SimulationStepRecord,
  StateBoundaries,
  VariableDeclaration,
  VariableValue,
} from '../../types/flow';
import { SimulationCompiler } from '../../engine/simulationEngine';
import { EntityStatePanel } from './EntityStatePanel';
import { ExecutionTracePanel } from './ExecutionTracePanel';
import { ExecutionInspectorPanel } from './ExecutionInspectorPanel';
import { ExecutionSummaryPanel } from './ExecutionSummaryPanel';
import { NodeInspectorPanel } from './NodeInspectorPanel';
import { EdgeInspectorPanel } from './EdgeInspectorPanel';
import { InvariantsPanel } from './InvariantsPanel';
import { collectAvailableVariables } from './VariableChips';

type SidebarTab = 'run' | 'entities' | 'trace' | 'summary' | 'invariants';

interface SidebarRightProps {
  scene: Scene;
  selectedNode: FlowNode | null;
  selectedEdge?: FlowEdge | null;
  liveEntitiesState: Record<string, Record<string, any>>;
  liveVariables?: Record<string, VariableValue>;
  stepRecords: SimulationStepRecord[];
  currentStepIndex: number;
  simulationStatus: SimulationStatus;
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
  simulationStatus,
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
  const [activeTab, setActiveTab] = useState<SidebarTab>('run');
  const validationIssues = useMemo(() => SimulationCompiler.validateScene(scene), [scene]);
  const availableVariables = useMemo(() => collectAvailableVariables(scene), [scene]);
  const previousStatusRef = useRef<SimulationStatus>(simulationStatus);

  // Open the run summary as soon as the simulation finishes. A manual tab
  // choice afterwards is left alone.
  useEffect(() => {
    const previous = previousStatusRef.current;
    previousStatusRef.current = simulationStatus;
    if (
      simulationStatus === 'completed' &&
      previous !== 'completed' &&
      !selectedNode &&
      !selectedEdge &&
      stepRecords.length > 0
    ) {
      setActiveTab('summary');
    }
  }, [simulationStatus, selectedNode, selectedEdge, stepRecords.length]);

  const entityNodes = scene.nodes.filter((n) => n.type === 'entity' || n.type === 'data_store');

  const handleInspectStateBefore = (stepIndex: number) => {
    onSelectStep(stepIndex);
    setActiveTab('entities');
    if (selectedNode) onSelectNode(null);
  };

  const tabs: Array<{ id: SidebarTab; label: string; count?: number }> = [
    { id: 'run', label: 'Run' },
    { id: 'entities', label: 'State', count: entityNodes.length },
    { id: 'trace', label: 'Trace', count: stepRecords.length },
    { id: 'summary', label: 'Summary' },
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
            stepRecords={stepRecords}
            currentStepIndex={currentStepIndex}
            onSelectStep={onSelectStep}
            onInspectStateBefore={handleInspectStateBefore}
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
          <div className="flex items-stretch border-b border-line px-1 shrink-0 h-10">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                data-tour={
                  tab.id === 'entities' ? 'state-tab' : tab.id === 'invariants' ? 'asserts-tab' : undefined
                }
                className={`relative px-2.5 text-[12px] font-medium transition-colors ${
                  activeTab === tab.id ? 'text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  {tab.label}
                  {tab.count !== undefined && (
                    <span className="font-mono text-[10.5px] text-faint">{tab.count}</span>
                  )}
                </span>
                {activeTab === tab.id && (
                  <span className="absolute left-2 right-2 -bottom-px h-[2px] bg-ink rounded-full" />
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {activeTab === 'run' && (
              <ExecutionInspectorPanel
                stepRecords={stepRecords}
                currentStepIndex={currentStepIndex}
                simulationStatus={simulationStatus}
                onSelectStep={onSelectStep}
                onInspectStateBefore={handleInspectStateBefore}
                onOpenSummary={() => setActiveTab('summary')}
              />
            )}

            {activeTab === 'entities' && (
              <EntityStatePanel
                scene={scene}
                entityNodes={entityNodes}
                liveEntitiesState={liveEntitiesState}
                sceneVariables={scene.variables}
                liveVariables={liveVariables}
                canModify={canModify}
                onUpdateSceneVariables={onUpdateSceneVariables}
                activeNodeId={activeNodeId}
                stepRecords={stepRecords}
                currentStepIndex={currentStepIndex}
                onSelectEntity={(id) => onSelectNode(id)}
                onSelectStep={onSelectStep}
              />
            )}

            {activeTab === 'trace' && (
              <ExecutionTracePanel
                stepRecords={stepRecords}
                currentStepIndex={currentStepIndex}
                onSelectStep={onSelectStep}
              />
            )}

            {activeTab === 'summary' && (
              <ExecutionSummaryPanel
                scene={scene}
                stepRecords={stepRecords}
                currentStepIndex={currentStepIndex}
                validationIssues={validationIssues}
                onSelectStep={(stepIndex) => {
                  onSelectStep(stepIndex);
                  setActiveTab('run');
                }}
                onSelectNode={(id) => onSelectNode(id)}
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
