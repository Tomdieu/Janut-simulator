import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Scene, FlowNode, FlowEdge, FlowNodeType, SimulationStepRecord, TokenPacketData } from './types/flow';
import { TEMPLATES } from './data/defaultTemplates';
import { SimulationCompiler } from './engine/simulationEngine';
import { Header } from './components/Header';
import { PaletteToolbar } from './components/panels/PaletteToolbar';
import { FlowCanvas } from './components/canvas/FlowCanvas';
import { PlaybackDeck } from './components/panels/PlaybackDeck';
import { SidebarRight } from './components/panels/SidebarRight';
import { JsonModal } from './components/modals/JsonModal';
import { ShareModal } from './components/modals/ShareModal';
import { SaveVideoModal } from './components/modals/SaveVideoModal';
import { SimulationVideoRecorder } from './engine/videoRecorder';
import { parseSharedSceneFromLocation } from './utils/shareUtils';
import { CheckCircle2, Sparkles, X } from 'lucide-react';

export default function App() {
  // Shared simulation detected in URL on startup
  const [sharedLoadedNotice, setSharedLoadedNotice] = useState<string | null>(() => {
    const shared = parseSharedSceneFromLocation();
    return shared ? shared.scene.title : null;
  });

  // Current active scene
  const [scene, setScene] = useState<Scene>(() => {
    // 1. Check if opened via shareable URL (?flow=... or #flow=...)
    const shared = parseSharedSceneFromLocation();
    if (shared) {
      return shared.scene;
    }
    try {
      const savedVersion = localStorage.getItem('flow_sim_version');
      const CURRENT_VERSION = 'v4_unconstrained_flowchart';
      if (savedVersion === CURRENT_VERSION) {
        const saved = localStorage.getItem('flow_sim_current_scene');
        if (saved) return JSON.parse(saved);
      }
    } catch {
      // fallback
    }
    return TEMPLATES[0]; // GoFundMe canonical
  });

  // Selected node / edge
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Simulation state
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>('idle');
  const [stepRecords, setStepRecords] = useState<SimulationStepRecord[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [liveEntitiesState, setLiveEntitiesState] = useState<Record<string, Record<string, any>>>({});

  // Active step highlights
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [activeEdgeId, setActiveEdgeId] = useState<string | null>(null);
  const [activeToken, setActiveToken] = useState<TokenPacketData | null>(null);

  // Modals
  const [isJsonModalOpen, setIsJsonModalOpen] = useState<boolean>(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [isSaveVideoModalOpen, setIsSaveVideoModalOpen] = useState<boolean>(false);

  // Video recording state
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingProgress, setRecordingProgress] = useState<{
    currentStep: number;
    totalSteps: number;
    elapsedSeconds: number;
  } | null>(null);
  const [recordedVideoBlob, setRecordedVideoBlob] = useState<Blob | null>(null);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [recordedVideoDuration, setRecordedVideoDuration] = useState<number>(0);

  const videoRecorderRef = useRef<SimulationVideoRecorder | null>(null);

  // Ref to hold playback timer
  const playTimerRef = useRef<number | null>(null);

  // Compile scene steps whenever graph structure / properties change
  const recompileSimulation = useCallback((currentScene: Scene) => {
    const steps = SimulationCompiler.compileScene(currentScene);
    setStepRecords(steps);

    // Initial entities state
    const initialStates: Record<string, Record<string, any>> = {};
    currentScene.nodes.forEach((n) => {
      if (n.type === 'entity' || n.type === 'data_store') {
        initialStates[n.id] = JSON.parse(JSON.stringify((n as any).state || {}));
      }
    });

    if (steps.length > 0) {
      setLiveEntitiesState(steps[0].entitySnapshot || initialStates);
      setActiveNodeId(steps[0].nodeId);
      setActiveEdgeId(steps[0].edgeTraversedId || null);
      setActiveToken(steps[0].token || null);
      setCurrentStepIndex(0);
    } else {
      setLiveEntitiesState(initialStates);
      setActiveNodeId(null);
      setActiveEdgeId(null);
      setActiveToken(null);
      setCurrentStepIndex(0);
    }
    setStatus('idle');
  }, []);

  // Compute a structural hash of the scene (only types, parameters, rules, edges - NOT positions)
  // This ensures moving/dragging nodes on all axes is 120 FPS fluid and never resets or interrupts playback!
  const topologyKey = JSON.stringify({
    id: scene.id,
    nodes: scene.nodes.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      subType: (n as any).subType,
      state: (n as any).state,
      valueAmount: (n as any).valueAmount,
      currency: (n as any).currency,
      unit: n.unit,
      ruleType: (n as any).ruleType,
      splitA: (n as any).splitPercentageA,
      splitB: (n as any).splitPercentageB,
      thresholdValue: (n as any).thresholdValue,
      maxIterations: (n as any).maxIterations,
    })),
    edges: scene.edges,
  });

  // Only recompile when graph topology or properties change
  useEffect(() => {
    recompileSimulation(scene);
  }, [topologyKey, recompileSimulation]);

  // Handle initial step parameter from URL if present
  useEffect(() => {
    const shared = parseSharedSceneFromLocation();
    if (shared && typeof shared.stepIndex === 'number' && stepRecords.length > 0) {
      const targetStep = Math.max(0, Math.min(stepRecords.length - 1, shared.stepIndex));
      setCurrentStepIndex(targetStep);
      const step = stepRecords[targetStep];
      if (step) {
        setActiveNodeId(step.nodeId);
        setActiveEdgeId(step.edgeTraversedId || null);
        setActiveToken(step.token || null);
        setLiveEntitiesState(step.entitySnapshot);
      }
    }
  }, [stepRecords]);

  // Debounced persistence to localStorage so position dragging is silky smooth
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('flow_sim_version', 'v4_unconstrained_flowchart');
        localStorage.setItem('flow_sim_current_scene', JSON.stringify(scene));
      } catch {
        // ignore
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [scene]);

  // Jump to specific step
  const applyStepIndex = useCallback((stepIdx: number, records = stepRecords) => {
    if (records.length === 0) return;
    const clamped = Math.max(0, Math.min(records.length - 1, stepIdx));
    setCurrentStepIndex(clamped);
    const step = records[clamped];

    setActiveNodeId(step.nodeId);
    setActiveEdgeId(step.edgeTraversedId || null);
    setActiveToken(step.token || null);
    setLiveEntitiesState(step.entitySnapshot);
  }, [stepRecords]);

  // Step Forward
  const handleStepForward = useCallback(() => {
    if (currentStepIndex < stepRecords.length - 1) {
      applyStepIndex(currentStepIndex + 1);
    } else {
      setStatus('completed');
    }
  }, [currentStepIndex, stepRecords.length, applyStepIndex]);

  // Step Back
  const handleStepBack = useCallback(() => {
    if (currentStepIndex > 0) {
      applyStepIndex(currentStepIndex - 1);
    }
  }, [currentStepIndex, applyStepIndex]);

  // Reset Simulation
  const handleResetSimulation = useCallback(() => {
    if (playTimerRef.current) {
      clearInterval(playTimerRef.current);
      playTimerRef.current = null;
    }
    setStatus('idle');
    applyStepIndex(0);
  }, [applyStepIndex]);

  // Play Continuous Simulation
  const handlePlay = useCallback(() => {
    if (stepRecords.length === 0) return;
    setStatus('running');

    // If already at end, restart from beginning
    if (currentStepIndex >= stepRecords.length - 1) {
      applyStepIndex(0);
    }
  }, [stepRecords.length, currentStepIndex, applyStepIndex]);

  // Pause Simulation
  const handlePause = useCallback(() => {
    setStatus('paused');
    if (playTimerRef.current) {
      clearInterval(playTimerRef.current);
      playTimerRef.current = null;
    }
  }, []);

  // Automated Canvas Video Recording
  const handleStartRecording = useCallback(() => {
    handlePause();
    if (stepRecords.length === 0) return;

    if (!videoRecorderRef.current) {
      videoRecorderRef.current = new SimulationVideoRecorder();
    }

    setIsRecording(true);
    setRecordingProgress({ currentStep: 0, totalSteps: stepRecords.length, elapsedSeconds: 0 });

    videoRecorderRef.current.startRecording({
      scene,
      stepRecords,
      onProgress: (stepIdx, totalSteps, elapsedSec) => {
        setRecordingProgress({ currentStep: stepIdx, totalSteps, elapsedSeconds: elapsedSec });
        applyStepIndex(stepIdx);
      },
      onComplete: (blob, url, durationSec) => {
        setIsRecording(false);
        setRecordingProgress(null);
        setRecordedVideoBlob(blob);
        setRecordedVideoUrl(url);
        setRecordedVideoDuration(durationSec);
        setIsSaveVideoModalOpen(true);
      },
      onError: (err) => {
        setIsRecording(false);
        setRecordingProgress(null);
        console.error('Video recording failed:', err);
      },
    });
  }, [scene, stepRecords, handlePause, applyStepIndex]);

  const handleStopRecording = useCallback(() => {
    if (videoRecorderRef.current) {
      videoRecorderRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  // Continuous playback tick effect
  useEffect(() => {
    if (status !== 'running') {
      if (playTimerRef.current) {
        clearInterval(playTimerRef.current);
        playTimerRef.current = null;
      }
      return;
    }

    const intervalTime = Math.max(300, 1600 / speedMultiplier);
    playTimerRef.current = window.setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev < stepRecords.length - 1) {
          const nextIdx = prev + 1;
          const step = stepRecords[nextIdx];
          setActiveNodeId(step.nodeId);
          setActiveEdgeId(step.edgeTraversedId || null);
          setActiveToken(step.token || null);
          setLiveEntitiesState(step.entitySnapshot);
          return nextIdx;
        } else {
          setStatus('completed');
          return prev;
        }
      });
    }, intervalTime);

    return () => {
      if (playTimerRef.current) {
        clearInterval(playTimerRef.current);
        playTimerRef.current = null;
      }
    };
  }, [status, speedMultiplier, stepRecords]);

  // Keyboard shortcut navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid hotkeys when typing in input/textarea
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (status === 'running') {
          handlePause();
        } else {
          handlePlay();
        }
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleStepForward();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleStepBack();
      } else if (e.code === 'Escape') {
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, handlePlay, handlePause, handleStepForward, handleStepBack]);

  // Scene Switching
  const handleSelectTemplate = (templateId: string) => {
    const found = TEMPLATES.find((t) => t.id === templateId);
    if (found) {
      handlePause();
      setScene(JSON.parse(JSON.stringify(found)));
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
    }
  };

  const handleNewBlankScene = () => {
    handlePause();
    const blank: Scene = {
      id: 'blank',
      title: 'Custom Flowchart',
      subtitle: 'Free 2D Workspace',
      description: 'Build your custom flow model on all axes from scratch.',
      category: 'Custom',
      flowchartType: 'process',
      nodes: [],
      edges: [],
    };
    setScene(blank);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  };

  // Node Mutations
  const handleAddNode = (type: FlowNodeType) => {
    const id = `${type}-${Date.now()}`;
    const x = 200 + Math.random() * 120;
    const y = 140 + Math.random() * 120;

    let newNode: FlowNode;
    if (type === 'start_end') {
      newNode = {
        id,
        type: 'start_end',
        subType: 'start',
        title: 'Start: Pre-Conditions',
        description: 'Verify entry conditions before execution',
        stateConstraint: 'Pre-Conditions Met == true',
        position: { x, y },
      };
    } else if (type === 'process' || type === 'action') {
      newNode = {
        id,
        type: 'process',
        title: 'New Process Task',
        description: 'Performs computational or state transformation',
        valueAmount: 100,
        currency: '$',
        position: { x, y },
      };
    } else if (type === 'decision' || type === 'condition') {
      newNode = {
        id,
        type: 'decision',
        ruleType: 'percentage_split',
        title: 'Decision Gateway',
        description: 'Routes workflow conditionally',
        splitPercentageA: 50,
        splitPercentageB: 50,
        branchALabel: 'Branch A (50%)',
        branchBLabel: 'Branch B (50%)',
        position: { x, y },
      };
    } else if (type === 'loop') {
      newNode = {
        id,
        type: 'loop',
        loopVariable: 'i',
        maxIterations: 3,
        loopCondition: 'Iteration < 3',
        continueBranchLabel: 'Continue Loop',
        exitBranchLabel: 'Exit Loop',
        title: 'Loop & Iteration Controller',
        description: 'Repeats flow blocks with feedback cycle',
        position: { x, y },
      };
    } else if (type === 'fork_join') {
      newNode = {
        id,
        type: 'fork_join',
        subType: 'fork',
        threadsCount: 2,
        title: 'Parallel Concurrency Fork',
        description: 'Forks simultaneous execution threads',
        position: { x, y },
      };
    } else if (type === 'input_output') {
      newNode = {
        id,
        type: 'input_output',
        ioType: 'input',
        resourceType: 'user_entry',
        title: 'Input / Output Resource',
        description: 'External data entry or generated report',
        valueAmount: 100,
        unit: '$',
        position: { x, y },
      };
    } else if (type === 'data_store' || type === 'entity') {
      newNode = {
        id,
        type: 'data_store',
        storageType: 'relational_db',
        title: 'Data Store (Persistence)',
        description: 'Persistent database or ledger storage',
        state: { balance: 0, currency: '$', status: 'Active' },
        position: { x, y },
      };
    } else {
      newNode = {
        id,
        type: 'actor',
        role: 'user',
        title: 'Swimlane Actor',
        description: 'Initiates workflow events',
        avatarColor: '#8B5CF6',
        position: { x, y },
      };
    }

    setScene((prev) => ({
      ...prev,
      nodes: [...prev.nodes, newNode],
    }));
    setSelectedNodeId(id);
  };

  // Node position update across all axes (X & Y)
  const handleUpdateNodePosition = (nodeId: string, x: number, y: number) => {
    setScene((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, position: { x, y } } : n)),
    }));
  };

  const handleUpdateNode = (updated: FlowNode) => {
    setScene((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === updated.id ? updated : n)),
    }));
  };

  const handleDeleteNode = (nodeId: string) => {
    setScene((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== nodeId),
      edges: prev.edges.filter((e) => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId),
    }));
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  };

  // Edge Mutations
  const handleAddEdge = (newEdge: FlowEdge) => {
    setScene((prev) => ({
      ...prev,
      edges: [...prev.edges, newEdge],
    }));
  };

  const handleDeleteEdge = (edgeId: string) => {
    setScene((prev) => ({
      ...prev,
      edges: prev.edges.filter((e) => e.id !== edgeId),
    }));
    if (selectedEdgeId === edgeId) setSelectedEdgeId(null);
  };

  const handleResetSceneToDefault = () => {
    handleResetSimulation();
    const found = TEMPLATES.find((t) => t.id === scene.id);
    if (found) {
      setScene(JSON.parse(JSON.stringify(found)));
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
    }
  };

  const selectedNode = scene.nodes.find((n) => n.id === selectedNodeId) || null;
  const currentStepRecord = stepRecords[currentStepIndex];

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Top Navigation Bar */}
      <Header
        currentSceneId={scene.id}
        onSelectScene={handleSelectTemplate}
        onOpenJsonModal={() => setIsJsonModalOpen(true)}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onStartRecording={handleStartRecording}
        isRecording={isRecording}
        onResetScene={handleResetSceneToDefault}
        onNewBlankScene={handleNewBlankScene}
      />

      {/* Shared Simulation Notification Banner */}
      {sharedLoadedNotice && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-4 py-2 bg-sky-950/90 border border-sky-600/70 rounded-full shadow-2xl backdrop-blur-md text-xs text-sky-200 animate-in fade-in slide-in-from-top-3">
          <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>
            Loaded shared simulation: <strong className="text-white">{sharedLoadedNotice}</strong>
          </span>
          <button
            onClick={() => setSharedLoadedNotice(null)}
            className="ml-2 p-0.5 rounded-full hover:bg-sky-800 text-sky-300 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Workspace Split */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Node Palette */}
        <PaletteToolbar onAddNode={handleAddNode} />

        {/* Center Interactive Stage Canvas (Movable across all axes freely) */}
        <main className="flex-1 relative overflow-hidden bg-slate-950">
          <FlowCanvas
            scene={scene}
            activeNodeId={activeNodeId}
            activeEdgeId={activeEdgeId}
            activeToken={activeToken}
            liveEntitiesState={liveEntitiesState}
            selectedNodeId={selectedNodeId}
            selectedEdgeId={selectedEdgeId}
            onSelectNode={setSelectedNodeId}
            onSelectEdge={setSelectedEdgeId}
            onUpdateNodePosition={handleUpdateNodePosition}
            onAddEdge={handleAddEdge}
            onDeleteNode={handleDeleteNode}
            onDeleteEdge={handleDeleteEdge}
            onOpenShareModal={() => setIsShareModalOpen(true)}
          />
        </main>

        {/* Right Inspector & State Sidebar */}
        <SidebarRight
          scene={scene}
          selectedNode={selectedNode}
          liveEntitiesState={liveEntitiesState}
          stepRecords={stepRecords}
          currentStepIndex={currentStepIndex}
          activeNodeId={activeNodeId}
          onSelectNode={setSelectedNodeId}
          onUpdateNode={handleUpdateNode}
          onDeleteNode={handleDeleteNode}
          onSelectStep={applyStepIndex}
        />
      </div>

      {/* Bottom Playback Control Deck */}
      <PlaybackDeck
        status={status}
        currentStepIndex={currentStepIndex}
        totalSteps={stepRecords.length}
        currentStepRecord={currentStepRecord}
        speedMultiplier={speedMultiplier}
        isRecording={isRecording}
        recordingProgress={recordingProgress}
        onPlay={handlePlay}
        onPause={handlePause}
        onStepForward={handleStepForward}
        onStepBack={handleStepBack}
        onReset={handleResetSimulation}
        onChangeSpeed={setSpeedMultiplier}
        onStartRecording={handleStartRecording}
        onStopRecording={handleStopRecording}
      />

      {/* Save / Load JSON Modal */}
      <JsonModal
        scene={scene}
        isOpen={isJsonModalOpen}
        onClose={() => setIsJsonModalOpen(false)}
        onLoadScene={(loaded) => {
          handlePause();
          setScene(loaded);
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
        }}
      />

      {/* Share Simulation Modal */}
      <ShareModal
        scene={scene}
        currentStepIndex={currentStepIndex}
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
      />

      {/* Save Recorded Video Modal */}
      <SaveVideoModal
        scene={scene}
        videoBlob={recordedVideoBlob}
        videoUrl={recordedVideoUrl}
        durationSeconds={recordedVideoDuration}
        isOpen={isSaveVideoModalOpen}
        onClose={() => setIsSaveVideoModalOpen(false)}
        onRecordAgain={() => {
          setIsSaveVideoModalOpen(false);
          setTimeout(handleStartRecording, 300);
        }}
      />
    </div>
  );
}
