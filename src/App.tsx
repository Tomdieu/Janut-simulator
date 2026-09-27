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
import { AuthModal } from './components/modals/AuthModal';
import { SimulationsManagerModal } from './components/modals/SimulationsManagerModal';
import { LandingPage } from './components/landing/LandingPage';
import { DocumentationPage } from './components/docs/DocumentationPage';
import { SimulationVideoRecorder } from './engine/videoRecorder';
import { parseSharedSceneFromLocation } from './utils/shareUtils';
import { useAuthStore } from './store/useAuthStore';
import { useSimulationsStore } from './store/useSimulationsStore';
import { CheckCircle2, Sparkles, X, Lock, GitFork, ArrowLeft } from 'lucide-react';

export default function App() {
  const { currentUser, isAuthenticated, canModifySimulation } = useAuthStore();
  const { getSimulationById, saveSimulation } = useSimulationsStore();

  // Landing Page vs. Simulator Workspace vs. Documentation view state
  const [currentView, setCurrentView] = useState<'landing' | 'simulator' | 'docs'>(() => {
    // 1. If opened via shareable URL (?flow=... or #flow=...), directly open simulator instance
    const shared = parseSharedSceneFromLocation();
    if (shared) return 'simulator';

    // 2. Check query or hash for documentation or specific simulation instance
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('docs') === 'true' || window.location.hash.includes('docs')) {
        return 'docs';
      }
      if (params.get('sim') || params.get('flow') || window.location.hash.includes('sim=')) {
        return 'simulator';
      }
    }

    // 3. User requirement: start on landing page so users must create account & sign in
    // to access the simulator workspace, while showcase examples can be opened directly as instances!
    return 'landing';
  });

  // Shared simulation detected in URL on startup
  const [sharedLoadedNotice, setSharedLoadedNotice] = useState<string | null>(() => {
    const shared = parseSharedSceneFromLocation();
    return shared ? shared.scene.title : null;
  });

  // Fork success notification banner
  const [forkNotice, setForkNotice] = useState<string | null>(null);

  // Auth modal state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const [authActionAfterLogin, setAuthActionAfterLogin] = useState<'open_simulator' | 'fork' | null>(null);

  // Simulations Manager modal state
  const [isSimulationsManagerOpen, setIsSimulationsManagerOpen] = useState<boolean>(false);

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

  // Authorization check for the current user against this simulation scene
  const canModify = canModifySimulation(scene);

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
        // If current user owns this custom scene, persist to simulations store
        if (currentUser && scene.ownerId === currentUser.id) {
          saveSimulation(scene);
        }
      } catch {
        // ignore
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [scene, currentUser, saveSimulation]);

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

  // Automated Canvas Video Recording (Available to everyone, including public viewers!)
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

  // Navigation from Landing Page to Simulator
  const handleOpenSimulatorFromLanding = (templateId?: string) => {
    if (templateId) {
      // User clicked a specific example simulation or custom saved model -> redirect directly to the instance!
      // Anyone can view & run it even if unauthenticated, but cannot modify it if not owner.
      const found = getSimulationById(templateId) || TEMPLATES.find((t) => t.id === templateId);
      if (found) {
        handlePause();
        setScene(JSON.parse(JSON.stringify(found)));
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
      }
      setCurrentView('simulator');
    } else {
      // Generic "Launch Simulator" / "Open Workspace"
      // Only users who created an account & signed in get access to the simulator workspace
      if (isAuthenticated && currentUser) {
        setCurrentView('simulator');
      } else {
        setAuthModalMode('signup');
        setAuthActionAfterLogin('open_simulator');
        setIsAuthModalOpen(true);
      }
    }
  };

  const handleOpenAuthModal = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode);
    setAuthActionAfterLogin('open_simulator');
    setIsAuthModalOpen(true);
  };

  // Fork the current simulation to become owner with full editing rights
  const handleForkCurrentScene = () => {
    if (!isAuthenticated || !currentUser) {
      setAuthModalMode('signup');
      setAuthActionAfterLogin('fork');
      setIsAuthModalOpen(true);
      return;
    }

    const forked: Scene = {
      ...JSON.parse(JSON.stringify(scene)),
      id: `custom-${Date.now()}`,
      title: `${scene.title} (My Fork)`,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      isPublicTemplate: false,
      category: 'Custom',
    };

    saveSimulation(forked);
    handlePause();
    setScene(forked);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setForkNotice(`Fork created! You are now the owner of "${forked.title}" with full editing rights.`);
  };

  const handleAuthSuccess = () => {
    if (authActionAfterLogin === 'open_simulator') {
      setCurrentView('simulator');
    } else if (authActionAfterLogin === 'fork') {
      const activeUser = useAuthStore.getState().currentUser;
      if (activeUser) {
        const forked: Scene = {
          ...JSON.parse(JSON.stringify(scene)),
          id: `custom-${Date.now()}`,
          title: `${scene.title} (My Fork)`,
          ownerId: activeUser.id,
          ownerName: activeUser.name,
          isPublicTemplate: false,
          category: 'Custom',
        };
        saveSimulation(forked);
        handlePause();
        setScene(forked);
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
        setForkNotice(`Fork created! You are now the owner of "${forked.title}" with full editing rights.`);
        setCurrentView('simulator');
      }
    }
    setAuthActionAfterLogin(null);
  };

  // Scene Switching
  const handleSelectTemplate = (templateId: string) => {
    const found = getSimulationById(templateId) || TEMPLATES.find((t) => t.id === templateId);
    if (found) {
      handlePause();
      setScene(JSON.parse(JSON.stringify(found)));
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
    }
  };

  const handleNewBlankScene = () => {
    if (!canModify && (!isAuthenticated || !currentUser)) {
      setAuthModalMode('signup');
      setAuthActionAfterLogin('open_simulator');
      setIsAuthModalOpen(true);
      return;
    }
    handlePause();
    const blank: Scene = {
      id: `custom-${Date.now()}`,
      title: 'Custom Flowchart',
      subtitle: 'Free 2D Workspace',
      description: 'Build your custom flow model on all axes from scratch.',
      category: 'Custom',
      flowchartType: 'process',
      ownerId: currentUser?.id,
      ownerName: currentUser?.name,
      isPublicTemplate: false,
      nodes: [],
      edges: [],
    };
    if (currentUser) {
      saveSimulation(blank);
    }
    setScene(blank);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  };

  const handleSimulationDeleted = (deletedId: string) => {
    if (scene.id === deletedId) {
      handlePause();
      setScene(JSON.parse(JSON.stringify(TEMPLATES[0])));
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setForkNotice('The active simulation was deleted from your library. Reverted to default template.');
    }
  };

  // Node Mutations - Guarded by canModify permission
  const handleAddNode = (type: FlowNodeType) => {
    if (!canModify) {
      handleForkCurrentScene();
      return;
    }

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
        title: 'Fork / Parallel Split',
        description: 'Splits execution into parallel paths',
        position: { x, y },
      };
    } else if (type === 'input_output') {
      newNode = {
        id,
        type: 'input_output',
        ioType: 'input',
        resourceType: 'user_entry',
        title: 'I/O Boundary Payload',
        description: 'External user or API parameter',
        valueAmount: 100,
        unit: '$',
        position: { x, y },
      };
    } else if (type === 'data_store' || type === 'entity') {
      newNode = {
        id,
        type: 'data_store',
        storageType: 'relational_db',
        title: 'Data Store / Ledger',
        description: 'Persistent state holder',
        state: {
          balance: 0,
          recordsCount: 0,
        },
        position: { x, y },
      };
    } else {
      newNode = {
        id,
        type: 'actor',
        title: 'System Actor',
        role: 'Service / Department',
        avatarColor: '#38BDF8',
        position: { x, y },
      };
    }

    setScene((prev) => ({
      ...prev,
      nodes: [...prev.nodes, newNode],
    }));
    setSelectedNodeId(id);
  };

  const handleUpdateNodePosition = useCallback((nodeId: string, x: number, y: number) => {
    if (!canModify) return;
    setScene((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, position: { x, y } } : n)),
    }));
  }, [canModify]);

  const handleUpdateNode = (updated: FlowNode) => {
    if (!canModify) return;
    setScene((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === updated.id ? updated : n)),
    }));
  };

  const handleDeleteNode = (nodeId: string) => {
    if (!canModify) {
      handleForkCurrentScene();
      return;
    }
    setScene((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== nodeId),
      edges: prev.edges.filter((e) => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId),
    }));
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  };

  const handleAddEdge = (newEdge: FlowEdge) => {
    if (!canModify) {
      handleForkCurrentScene();
      return;
    }
    setScene((prev) => ({
      ...prev,
      edges: [...prev.edges, newEdge],
    }));
  };

  const handleDeleteEdge = (edgeId: string) => {
    if (!canModify) {
      handleForkCurrentScene();
      return;
    }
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

  // View: Landing Page
  if (currentView === 'landing') {
    return (
      <>
        <LandingPage
          onOpenSimulator={handleOpenSimulatorFromLanding}
          onOpenAuthModal={handleOpenAuthModal}
          onOpenSimulationsManager={() => setIsSimulationsManagerOpen(true)}
          onNavigateDocs={() => setCurrentView('docs')}
        />

        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
        />

        <SimulationsManagerModal
          isOpen={isSimulationsManagerOpen}
          activeSceneId={scene.id}
          onClose={() => setIsSimulationsManagerOpen(false)}
          onSelectSimulation={(selected) => {
            handlePause();
            setScene(JSON.parse(JSON.stringify(selected)));
            setSelectedNodeId(null);
            setSelectedEdgeId(null);
            setCurrentView('simulator');
          }}
          onCreateNewSimulation={() => {
            handleNewBlankScene();
            setCurrentView('simulator');
          }}
          onSimulationDeleted={handleSimulationDeleted}
        />
      </>
    );
  }

  // View: Documentation Page
  if (currentView === 'docs') {
    return (
      <>
        <DocumentationPage
          onNavigateHome={() => setCurrentView('landing')}
          onOpenSimulator={(templateId) => {
            handleOpenSimulatorFromLanding(templateId);
          }}
          onOpenAuthModal={handleOpenAuthModal}
          onOpenSimulationsManager={() => setIsSimulationsManagerOpen(true)}
        />

        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
        />

        <SimulationsManagerModal
          isOpen={isSimulationsManagerOpen}
          activeSceneId={scene.id}
          onClose={() => setIsSimulationsManagerOpen(false)}
          onSelectSimulation={(selected) => {
            handlePause();
            setScene(JSON.parse(JSON.stringify(selected)));
            setSelectedNodeId(null);
            setSelectedEdgeId(null);
            setCurrentView('simulator');
          }}
          onCreateNewSimulation={() => {
            handleNewBlankScene();
            setCurrentView('simulator');
          }}
          onSimulationDeleted={handleSimulationDeleted}
        />
      </>
    );
  }

  // View: Interactive Simulator Workspace
  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Top Navigation Bar */}
      <Header
        currentSceneId={scene.id}
        scene={scene}
        canModify={canModify}
        onSelectScene={handleSelectTemplate}
        onOpenJsonModal={() => setIsJsonModalOpen(true)}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onOpenSimulationsManager={() => setIsSimulationsManagerOpen(true)}
        onStartRecording={handleStartRecording}
        isRecording={isRecording}
        onResetScene={handleResetSceneToDefault}
        onNewBlankScene={handleNewBlankScene}
        onForkScene={handleForkCurrentScene}
        onNavigateLanding={() => setCurrentView('landing')}
        onNavigateDocs={() => setCurrentView('docs')}
        onOpenAuthModal={handleOpenAuthModal}
      />

      {/* Public Viewer Mode Warning Banner */}
      {!canModify && (
        <div className="bg-amber-950/90 border-b border-amber-800/80 px-4 py-2 flex items-center justify-between text-xs text-amber-200 z-20">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              <strong>Public Viewer Mode:</strong> Anyone with access can run simulations and record Full HD video. Only the author ({scene.ownerName || 'Creator'}) can modify nodes and rules.
            </span>
          </div>
          <button
            onClick={handleForkCurrentScene}
            className="flex items-center gap-1.5 px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-colors shadow-sm shrink-0 cursor-pointer"
          >
            <GitFork className="w-3.5 h-3.5" />
            <span>Fork to Modify</span>
          </button>
        </div>
      )}

      {/* Forked Copy Created Banner */}
      {forkNotice && (
        <div className="bg-emerald-950/90 border-b border-emerald-800/80 px-4 py-2 flex items-center justify-between text-xs text-emerald-200 z-20 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{forkNotice}</span>
          </div>
          <button
            onClick={() => setForkNotice(null)}
            className="p-1 rounded hover:bg-emerald-900 text-emerald-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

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
        <PaletteToolbar
          onAddNode={handleAddNode}
          canModify={canModify}
          onForkScene={handleForkCurrentScene}
        />

        {/* Center Interactive Stage Canvas (Movable across all axes freely!) */}
        <main className="flex-1 relative overflow-hidden bg-slate-950">
          <FlowCanvas
            scene={scene}
            activeNodeId={activeNodeId}
            activeEdgeId={activeEdgeId}
            activeToken={activeToken}
            liveEntitiesState={liveEntitiesState}
            selectedNodeId={selectedNodeId}
            selectedEdgeId={selectedEdgeId}
            canModify={canModify}
            onSelectNode={setSelectedNodeId}
            onSelectEdge={setSelectedEdgeId}
            onUpdateNodePosition={handleUpdateNodePosition}
            onAddEdge={handleAddEdge}
            onDeleteNode={handleDeleteNode}
            onDeleteEdge={handleDeleteEdge}
            onOpenShareModal={() => setIsShareModalOpen(true)}
            onForkScene={handleForkCurrentScene}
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
          canModify={canModify}
          onForkScene={handleForkCurrentScene}
          onSelectNode={setSelectedNodeId}
          onUpdateNode={handleUpdateNode}
          onDeleteNode={handleDeleteNode}
          onSelectStep={applyStepIndex}
        />
      </div>

      {/* Bottom Playback Control Deck (Always active, even for public viewers) */}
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

      {/* Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        initialMode={authModalMode}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      {/* Simulations Manager Modal */}
      <SimulationsManagerModal
        isOpen={isSimulationsManagerOpen}
        activeSceneId={scene.id}
        onClose={() => setIsSimulationsManagerOpen(false)}
        onSelectSimulation={(selected) => {
          handlePause();
          setScene(JSON.parse(JSON.stringify(selected)));
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
        }}
        onCreateNewSimulation={handleNewBlankScene}
        onSimulationDeleted={handleSimulationDeleted}
      />
    </div>
  );
}
