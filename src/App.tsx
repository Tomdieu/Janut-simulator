import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { Scene, FlowNode, FlowEdge, FlowNodeType, SimulationStepRecord, StateBoundaries, TokenPacketData, VariableDeclaration, VariableValue } from './types/flow';
import { TEMPLATES } from './data/defaultTemplates';
import { SimulationCompiler } from './engine/simulationEngine';
import { getFailedNodeIds } from './engine/executionAnalysis';
import { Header } from './components/Header';
import { PaletteToolbar } from './components/panels/PaletteToolbar';
import { FlowCanvas } from './components/canvas/FlowCanvas';
import { PlaybackDeck } from './components/panels/PlaybackDeck';
import { SidebarRight } from './components/panels/SidebarRight';
import { JsonModal } from './components/modals/JsonModal';
import { ShareModal } from './components/modals/ShareModal';
import { AiGenerateModal } from './components/modals/AiGenerateModal';
import { SaveVideoModal } from './components/modals/SaveVideoModal';
import { AuthModal } from './components/modals/AuthModal';
import { SimulationsManagerModal } from './components/modals/SimulationsManagerModal';
import {
  AboutPage,
  AdminPage,
  ContactPage,
  DashboardPage,
  DocumentationPage,
  FaqPage,
  LandingPage,
  McpPage,
  PrivacyPage,
  TermsPage,
} from './pages';
import { getCanonicalRedirect, matchRoute } from './pages/routes';
import { SimulationVideoRecorder } from './engine/videoRecorder';
import { parseSharedSceneFromLocation } from './utils/shareUtils';
import { useAuthStore } from './store/useAuthStore';
import { usePageSeo } from './lib/seo';
import { createSimulationId } from './lib/simulationId';
import { useSimulationsStore, fetchPublicSimulationBySlug } from './store/useSimulationsStore';
import { CheckCircle2, Sparkles, X, Lock, GitFork, ArrowLeft } from 'lucide-react';
import posthog, { isPostHogConfigured } from './lib/posthog';
import { appLogger } from './lib/logger';
import { useSceneHistory } from './hooks/useSceneHistory';

function tokensForStep(step?: SimulationStepRecord): TokenPacketData[] {
  if (!step) return [];
  // A join consumes every arriving branch signal, so animate all of them.
  if (step.arrivalTokens && step.arrivalTokens.length > 0) {
    return step.arrivalTokens;
  }
  return (step.parallelSteps || []) // one token per parallel branch in the same step
    .map((visit) => visit.token)
    .filter((token): token is TokenPacketData => Boolean(token));
}

function getShareSlugFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const slug = new URLSearchParams(window.location.search).get('share');
  return slug && slug.trim() ? slug.trim() : null;
}

function createBlankScene(owner?: { id?: string; name?: string }): Scene {
  return {
    id: createSimulationId('custom', owner?.id),
    title: 'Custom Flowchart',
    subtitle: 'Free 2D Workspace',
    description: 'Build your own flow model from scratch.',
    category: 'Custom',
    flowchartType: 'process',
    ownerId: owner?.id,
    ownerName: owner?.name,
    isPublicTemplate: false,
    nodes: [],
    edges: [],
  };
}

export default function App() {
  const { currentUser, isAuthenticated, canModifySimulation } = useAuthStore();
  const {
    getSimulationById,
    saveSimulation,
    error: simulationError,
    clearError: clearSimulationError,
  } = useSimulationsStore();
  const location = useLocation();
  const navigate = useNavigate();

  const pathname = location.pathname;

  // The URL decides the page. The route table is in src/pages/routes.ts.
  const { view: currentView, sceneId: routeSceneId } = matchRoute(
    pathname,
    location.search,
    location.hash
  );

  // Per-page title, description, canonical link, and social tags.
  usePageSeo(currentView);

  // Redirect legacy URLs and unknown paths to their canonical route
  useEffect(() => {
    const redirect = getCanonicalRedirect(
      pathname,
      location.search,
      location.hash,
      Boolean(parseSharedSceneFromLocation())
    );
    if (redirect) navigate(redirect, { replace: true });
  }, [location, pathname, navigate]);

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Shared simulation detected in URL on startup
  const [sharedLoadedNotice, setSharedLoadedNotice] = useState<string | null>(() => {
    const shared = parseSharedSceneFromLocation();
    return shared ? shared.scene.title : null;
  });

  // Short public share link (?share=<slug>) read from Supabase
  const [pendingShareSlug, setPendingShareSlug] = useState<string | null>(() =>
    getShareSlugFromLocation()
  );

  // Fork success notification banner
  const [forkNotice, setForkNotice] = useState<string | null>(null);

  // Auth modal state. The pending action is saved in sessionStorage so it
  // survives the page reload that can follow a Clerk sign-in.
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const [authActionAfterLogin, setAuthActionAfterLogin] = useState<'open_simulator' | 'fork' | null>(() => {
    try {
      const saved = sessionStorage.getItem('janut_pending_auth_action');
      return saved === 'fork' || saved === 'open_simulator' ? saved : null;
    } catch {
      return null;
    }
  });

  const saveAuthAction = (action: 'open_simulator' | 'fork' | null) => {
    setAuthActionAfterLogin(action);
    try {
      if (action) sessionStorage.setItem('janut_pending_auth_action', action);
      else sessionStorage.removeItem('janut_pending_auth_action');
    } catch {
      // sessionStorage can be blocked in some browsers.
    }
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    saveAuthAction(null);
  };

  // Simulations Manager modal state
  const [isSimulationsManagerOpen, setIsSimulationsManagerOpen] = useState<boolean>(false);

  // Current active scene with undo/redo history for canvas edits
  const {
    scene,
    commitScene,
    replaceScene,
    undo: undoScene,
    redo: redoScene,
    canUndo,
    canRedo,
  } = useSceneHistory(() => {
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
    return TEMPLATES[0]
      ? JSON.parse(JSON.stringify(TEMPLATES[0]))
      : createBlankScene(currentUser ? { id: currentUser.id, name: currentUser.name } : undefined);
  });

  // Authorization check for the current user against this simulation scene
  const canModify = canModifySimulation(scene);

  const handleUndoCanvas = useCallback(() => {
    if (!canModify) return;
    undoScene();
  }, [canModify, undoScene]);

  const handleRedoCanvas = useCallback(() => {
    if (!canModify) return;
    redoScene();
  }, [canModify, redoScene]);


  // Auto-fork public examples for signed-in users so they can edit them
  useEffect(() => {
    if (!isAuthenticated || !currentUser) return;
    if (scene.ownerId) return;
    if (scene.category === 'Custom') return;
    const forked: Scene = {
      ...JSON.parse(JSON.stringify(scene)),
      id: createSimulationId('custom', currentUser.id),
      title: `${scene.title} (My Fork)`,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      isPublicTemplate: false,
      isPublicShare: false,
      shareSlug: undefined,
      category: 'Custom',
    };
    saveSimulation(forked);
    if (isPostHogConfigured) {
      posthog.capture('simulation_auto_forked', {
        source_scene_id: scene.id,
        flowchart_type: forked.flowchartType,
      });
    }
    handlePause();
    replaceScene(forked);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setForkNotice(`Fork created! You are now the owner of "${forked.title}" with full editing rights.`);
    navigate(`/simulator/${encodeURIComponent(forked.id)}`);
  }, [scene.id, isAuthenticated, currentUser]);

  // Selected node / edge
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Clear selected node/edge if an undo/redo/delete removed it from the canvas
  useEffect(() => {
    if (selectedNodeId && !scene.nodes.some((n) => n.id === selectedNodeId)) {
      setSelectedNodeId(null);
    }
    if (selectedEdgeId && !scene.edges.some((e) => e.id === selectedEdgeId)) {
      setSelectedEdgeId(null);
    }
  }, [scene, selectedNodeId, selectedEdgeId]);


  // Simulation state
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>('idle');
  const [stepRecords, setStepRecords] = useState<SimulationStepRecord[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [liveEntitiesState, setLiveEntitiesState] = useState<Record<string, Record<string, any>>>({});
  const [liveVariables, setLiveVariables] = useState<Record<string, VariableValue>>({});

  // Active step highlights
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [activeEdgeId, setActiveEdgeId] = useState<string | null>(null);
  const [activeToken, setActiveToken] = useState<TokenPacketData | null>(null);
  const [parallelTokens, setParallelTokens] = useState<TokenPacketData[]>([]);

  // Modals
  const [isJsonModalOpen, setIsJsonModalOpen] = useState<boolean>(false);
  const [isAiGenerateModalOpen, setIsAiGenerateModalOpen] = useState<boolean>(false);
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
      setLiveVariables(steps[0].variablesSnapshot || {});
      setActiveNodeId(steps[0].nodeId);
      setActiveEdgeId(steps[0].edgeTraversedId || null);
      setActiveToken(steps[0].token || null);
      setParallelTokens(tokensForStep(steps[0]));
      setCurrentStepIndex(0);
    } else {
      const initialVars: Record<string, VariableValue> = {};
      (currentScene.variables || []).forEach((v) => {
        if (v.name?.trim()) initialVars[v.name.trim()] = v.initialValue;
      });
      setLiveEntitiesState(initialStates);
      setLiveVariables(initialVars);
      setActiveNodeId(null);
      setActiveEdgeId(null);
      setActiveToken(null);
      setParallelTokens([]);
      setCurrentStepIndex(0);
    }
    setStatus('idle');
  }, []);

  // Compute a structural hash of the scene (only types, parameters, rules, edges - NOT positions)
  // This ensures moving/dragging nodes on all axes is 120 FPS fluid and never resets or interrupts playback!
  const topologyKey = JSON.stringify({
    id: scene.id,
    variables: scene.variables || [],
    nodes: scene.nodes.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      subType: (n as any).subType,
      state: (n as any).state,
      valueAmount: (n as any).valueAmount,
      valueExpression: (n as any).valueExpression,
      declaredVariables: (n as any).declaredVariables,
      currency: (n as any).currency,
      unit: n.unit,
      ruleType: (n as any).ruleType,
      splitA: (n as any).splitPercentageA,
      splitAExpr: (n as any).splitPercentageAExpression,
      splitB: (n as any).splitPercentageB,
      thresholdValue: (n as any).thresholdValue,
      thresholdValueExpr: (n as any).thresholdValueExpression,
      thresholdVariable: (n as any).thresholdVariable,
      thresholdOperator: (n as any).thresholdOperator,
      conditionExpression: (n as any).conditionExpression,
      conditions: (n as any).conditions,
      maxIterations: (n as any).maxIterations,
      maxIterationsExpr: (n as any).maxIterationsExpression,
      loopCondition: (n as any).loopCondition,
      loopVariable: (n as any).loopVariable,
      outputTemplate: (n as any).outputTemplate,
      templateDesc: n.description?.includes('{{') ? n.description : undefined,
      assignments: (n as any).assignments,
      stateConstraint: (n as any).stateConstraint,
      ioType: (n as any).ioType,
      request: (n as any).request,
    })),
    edges: scene.edges.map((edge) => ({
      id: edge.id,
      sourceNodeId: edge.sourceNodeId,
      sourcePort: edge.sourcePort,
      targetNodeId: edge.targetNodeId,
      targetPort: edge.targetPort,
      label: edge.label,
      condition: edge.condition,
      isDefault: edge.isDefault,
      isLoopBack: edge.isLoopBack,
      isParallelBranch: edge.isParallelBranch,
      valuePayload: edge.valuePayload,
    })),
  });

  // Only recompile when graph topology or properties change
  useEffect(() => {
    recompileSimulation(scene);
  }, [topologyKey, recompileSimulation]);

  // Track a shared model opened from a long link.
  useEffect(() => {
    const shared = parseSharedSceneFromLocation();
    if (shared && isPostHogConfigured) {
      posthog.capture('shared_simulation_opened', {
        scene_id: shared.scene.id,
        flowchart_type: shared.scene.flowchartType,
        node_count: shared.scene.nodes.length,
        source: 'long_link',
      });
    }
  }, []);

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
        setParallelTokens(tokensForStep(step));
        setLiveEntitiesState(step.entitySnapshot);
        setLiveVariables(step.variablesSnapshot || {});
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
    setParallelTokens(tokensForStep(step));
    setLiveEntitiesState(step.entitySnapshot);
    setLiveVariables(step.variablesSnapshot || {});
  }, [stepRecords]);

  // End of run: keep the last node active but turn off the last connector.
  const completeSimulation = useCallback(() => {
    setStatus('completed');
    setActiveEdgeId(null);
    setActiveToken(null);
    setParallelTokens([]);
    const lastStep = stepRecords[stepRecords.length - 1];
    if (lastStep) setActiveNodeId(lastStep.nodeId);
  }, [stepRecords]);

  // Step Forward
  const handleStepForward = useCallback(() => {
    if (currentStepIndex < stepRecords.length - 1) {
      applyStepIndex(currentStepIndex + 1);
    } else {
      completeSimulation();
    }
  }, [currentStepIndex, stepRecords.length, applyStepIndex, completeSimulation]);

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

  // Play Continuous Simulation. Scenes with HTTP nodes send their requests first.
  const handlePlay = useCallback(async () => {
    if (stepRecords.length === 0) return;

    let records = stepRecords;
    if (SimulationCompiler.hasHttpNodes(scene)) {
      try {
        records = await SimulationCompiler.compileSceneAsync(scene);
        setStepRecords(records);
        applyStepIndex(0, records);
      } catch (err) {
        console.error('HTTP simulation run failed:', err);
      }
    }

    setStatus('running');
    if (isPostHogConfigured) {
      posthog.capture('simulation_played', {
        scene_id: scene.id,
        flowchart_type: scene.flowchartType,
        total_steps: records.length,
        speed_multiplier: speedMultiplier,
        http_requests: records.filter((r) => r.nodeType === 'http_request').length,
      });
    }

    // If already at end, restart from beginning
    if (currentStepIndex >= records.length - 1) {
      applyStepIndex(0, records);
    }
  }, [stepRecords, currentStepIndex, applyStepIndex, scene, speedMultiplier]);

  // A run reached its last step (autoplay or manual stepping)
  useEffect(() => {
    if (status !== 'completed' || !isPostHogConfigured) return;
    posthog.capture('simulation_completed', {
      scene_id: scene.id,
      flowchart_type: scene.flowchartType,
      total_steps: stepRecords.length,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Pause Simulation
  const handlePause = useCallback(() => {
    setStatus('paused');
    if (playTimerRef.current) {
      clearInterval(playTimerRef.current);
      playTimerRef.current = null;
    }
  }, []);

  // Load the simulation named in the URL (/simulator/:sceneId) once per route.
  // This must not react to every scene.id change, or importing a generated JSON
  // scene would immediately be overwritten by the simulation still in the URL.
  const loadedRouteSceneIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!routeSceneId) {
      loadedRouteSceneIdRef.current = null;
      return;
    }
    if (loadedRouteSceneIdRef.current === routeSceneId) return;
    loadedRouteSceneIdRef.current = routeSceneId;
    if (scene.id === routeSceneId) return;
    const found = getSimulationById(routeSceneId) || TEMPLATES.find((t) => t.id === routeSceneId);
    if (!found) return;
    handlePause();
    replaceScene(JSON.parse(JSON.stringify(found)));
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  }, [routeSceneId, scene.id, getSimulationById, handlePause]);

  // Load a public shared simulation by its short slug (?share=<slug>)
  useEffect(() => {
    if (!pendingShareSlug) return;
    let cancelled = false;
    const slug = pendingShareSlug;
    void (async () => {
      const shared = await fetchPublicSimulationBySlug(slug);
      if (cancelled) return;
      if (shared) {
        handlePause();
        replaceScene(shared);
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
        setSharedLoadedNotice(shared.title);
        appLogger.info('shared simulation loaded', {
          scene_id: shared.id,
          node_count: shared.nodes.length,
        });
        if (isPostHogConfigured) {
          posthog.capture('shared_simulation_opened', {
            scene_id: shared.id,
            flowchart_type: shared.flowchartType,
            node_count: shared.nodes.length,
            source: 'public_link',
          });
        }
      } else {
        appLogger.warn('shared simulation not found or not public');
        setSharedLoadedNotice(null);
      }
      setPendingShareSlug(null);
    })();
    return () => {
      cancelled = true;
    };
  }, [pendingShareSlug, handlePause]);

  // Jump to the step in a public share link (?share=<slug>&step=N)
  useEffect(() => {
    const slug = getShareSlugFromLocation();
    if (!slug || stepRecords.length === 0) return;
    const stepParam = new URLSearchParams(location.search).get('step');
    if (!stepParam) return;
    const parsed = parseInt(stepParam, 10);
    if (isNaN(parsed)) return;
    const targetStep = Math.max(0, Math.min(stepRecords.length - 1, parsed));
    const step = stepRecords[targetStep];
    if (!step) return;
    setCurrentStepIndex(targetStep);
    setActiveNodeId(step.nodeId);
    setActiveEdgeId(step.edgeTraversedId || null);
    setActiveToken(step.token || null);
    setParallelTokens(tokensForStep(step));
    setLiveEntitiesState(step.entitySnapshot);
    setLiveVariables(step.variablesSnapshot || {});
  }, [stepRecords, location.search]);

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
        if (isPostHogConfigured) {
          posthog.capture('video_recording_completed', {
            scene_id: scene.id,
            flowchart_type: scene.flowchartType,
            duration_seconds: Math.round(durationSec),
            total_steps: stepRecords.length,
          });
        }
      },
      onError: (err) => {
        setIsRecording(false);
        setRecordingProgress(null);
        console.error('Video recording failed:', err);
        if (isPostHogConfigured) posthog.captureException(err, { context: 'video_recording', scene_id: scene.id });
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
          setParallelTokens(tokensForStep(step));
          setLiveEntitiesState(step.entitySnapshot);
          setLiveVariables(step.variablesSnapshot || {});
          return nextIdx;
        } else {
          completeSimulation();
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
  }, [status, speedMultiplier, stepRecords, completeSimulation]);

  // Keyboard shortcut navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      // Avoid hotkeys when typing in input/textarea or editable content
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
        target.isContentEditable
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedoCanvas();
        else handleUndoCanvas();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && key === 'y') {
        e.preventDefault();
        handleRedoCanvas();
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
  }, [status, handlePlay, handlePause, handleStepForward, handleStepBack, handleUndoCanvas, handleRedoCanvas]);

  // Navigation from Landing Page to Simulator
  const handleOpenSimulatorFromLanding = (templateId?: string) => {
    if (templateId) {
      if (isPostHogConfigured) {
        posthog.capture('example_opened', { scene_id: templateId });
      }
      // User clicked a specific example simulation or custom saved model -> redirect directly to the instance!
      // Anyone can view & run it even if unauthenticated, but cannot modify it if not owner.
      const found = getSimulationById(templateId) || TEMPLATES.find((t) => t.id === templateId);
      if (found) {
        handlePause();
        replaceScene(JSON.parse(JSON.stringify(found)));
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
      }
      navigate(`/simulator/${encodeURIComponent(templateId)}`);
    } else {
      // Generic "Launch Simulator" / "Open Workspace"
      // Only users who created an account & signed in get access to the simulator workspace
      if (isAuthenticated && currentUser) {
        if (isPostHogConfigured) posthog.capture('simulator_opened');
        navigate('/simulator');
      } else {
        setAuthModalMode('signup');
        saveAuthAction('open_simulator');
        setIsAuthModalOpen(true);
      }
    }
  };

  const handleOpenAuthModal = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode);
    // Plain sign-in from a header keeps the user on the current page.
    saveAuthAction(null);
    if (isPostHogConfigured) {
      posthog.capture('auth_modal_opened', { mode });
    }
    setIsAuthModalOpen(true);
  };

  // Fork the current simulation to become owner with full editing rights
  const handleForkCurrentScene = () => {
    if (!isAuthenticated || !currentUser) {
      setAuthModalMode('signup');
      saveAuthAction('fork');
      setIsAuthModalOpen(true);
      return;
    }

    const forked: Scene = {
      ...JSON.parse(JSON.stringify(scene)),
      id: createSimulationId('custom', currentUser.id),
      title: `${scene.title} (My Fork)`,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      isPublicTemplate: false,
      isPublicShare: false,
      shareSlug: undefined,
      category: 'Custom',
    };

    saveSimulation(forked);
    if (isPostHogConfigured) {
      posthog.capture('simulation_forked', {
        scene_id: forked.id,
        source_scene_id: scene.id,
        flowchart_type: forked.flowchartType,
        source: 'workspace',
      });
    }
    handlePause();
    replaceScene(forked);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setForkNotice(`Fork created! You are now the owner of "${forked.title}" with full editing rights.`);
    navigate(`/simulator/${encodeURIComponent(forked.id)}`);
  };

  // Load imported JSON as a new simulation owned by the signed-in user.
  // The old code kept the foreign id, so the library and the title did not match.
  const handleImportJsonScene = (loaded: Scene) => {
    handlePause();
    const fresh: Scene = {
      ...(JSON.parse(JSON.stringify(loaded)) as Scene),
      id: currentUser
        ? createSimulationId('sim', currentUser.id)
        : createSimulationId('sim-import'),
      title: loaded.title?.trim() || 'Imported Flowchart',
      ownerId: currentUser?.id,
      ownerName: currentUser?.name,
      isPublicTemplate: false,
      isPublicShare: false,
      shareSlug: undefined,
      category: 'Custom',
    };
    saveSimulation(fresh);
    replaceScene(fresh);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    navigate(`/simulator/${encodeURIComponent(fresh.id)}`);
    setForkNotice(`Imported "${fresh.title}" as a new simulation.`);
    if (isPostHogConfigured) {
      posthog.capture('simulation_imported', {
        scene_id: fresh.id,
        flowchart_type: fresh.flowchartType,
        node_count: fresh.nodes.length,
      });
    }
  };

  // Rename the active simulation from the workspace header.
  const handleRenameScene = (nextTitle: string) => {
    const title = nextTitle.trim();
    if (!title || title === scene.title) return;
    const next: Scene = { ...scene, title };
    commitScene(next);
    saveSimulation(next);
    if (isPostHogConfigured) {
      posthog.capture('simulation_renamed', { scene_id: scene.id, source: 'workspace' });
    }
  };

  const handleAuthSuccess = () => {
    if (authActionAfterLogin === 'open_simulator') {
      navigate('/simulator');
    } else if (authActionAfterLogin === 'fork') {
      const activeUser = useAuthStore.getState().currentUser;
      if (activeUser) {
        const forked: Scene = {
          ...JSON.parse(JSON.stringify(scene)),
          id: createSimulationId('custom', activeUser.id),
          title: `${scene.title} (My Fork)`,
          ownerId: activeUser.id,
          ownerName: activeUser.name,
          isPublicTemplate: false,
          isPublicShare: false,
          shareSlug: undefined,
          category: 'Custom',
        };
        saveSimulation(forked);
        if (isPostHogConfigured) {
          posthog.capture('simulation_forked', {
            scene_id: forked.id,
            source_scene_id: scene.id,
            flowchart_type: forked.flowchartType,
            source: 'after_signup',
          });
        }
        handlePause();
        replaceScene(forked);
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
        setForkNotice(`Fork created! You are now the owner of "${forked.title}" with full editing rights.`);
        navigate(`/simulator/${encodeURIComponent(forked.id)}`);
      }
    }
    saveAuthAction(null);
  };

  // Run the pending action as soon as the signed-in user is ready.
  useEffect(() => {
    if (isAuthenticated && currentUser && authActionAfterLogin) {
      handleAuthSuccess();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, currentUser, authActionAfterLogin]);

  // Scene Switching
  const handleSelectTemplate = (templateId: string) => {
    const found = getSimulationById(templateId) || TEMPLATES.find((t) => t.id === templateId);
    if (found) {
      handlePause();
      replaceScene(JSON.parse(JSON.stringify(found)));
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
    }
    navigate(`/simulator/${encodeURIComponent(templateId)}`);
  };

  const handleNewBlankScene = () => {
    if (!canModify && (!isAuthenticated || !currentUser)) {
      setAuthModalMode('signup');
      saveAuthAction('open_simulator');
      setIsAuthModalOpen(true);
      return;
    }
    handlePause();
    const blank = createBlankScene(
      currentUser ? { id: currentUser.id, name: currentUser.name } : undefined
    );
    if (currentUser) {
      saveSimulation(blank);
    }
    if (isPostHogConfigured) {
      posthog.capture('simulation_created', {
        scene_id: blank.id,
        flowchart_type: blank.flowchartType,
        source: 'workspace',
      });
    }
    replaceScene(blank);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    navigate(`/simulator/${encodeURIComponent(blank.id)}`);
  };

  const handleSimulationDeleted = (deletedId: string) => {
    if (scene.id === deletedId) {
      handlePause();
      const fallback: Scene = TEMPLATES[0]
        ? JSON.parse(JSON.stringify(TEMPLATES[0]))
        : createBlankScene(currentUser ? { id: currentUser.id, name: currentUser.name } : undefined);
      replaceScene(fallback);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setForkNotice('The active simulation was deleted from your library.');
      navigate(`/simulator/${encodeURIComponent(fallback.id)}`, { replace: true });
    }
  };

  // Node Mutations - Guarded by canModify permission
  const handleAddNode = (type: FlowNodeType) => {
    if (!canModify) {
      handleForkCurrentScene();
      return;
    }
    if (isPostHogConfigured) {
      posthog.capture('node_added', { scene_id: scene.id, node_type: type });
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
        description: 'Runs one or more operations in sequence',
        assignments: [],
        position: { x, y },
      };
    } else if (type === 'decision' || type === 'condition') {
      newNode = {
        id,
        type: 'decision',
        ruleType: 'binary_branch',
        title: 'Decision Gateway',
        description: 'Routes workflow conditionally',
        conditionExpression: '',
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
        loopVariable: 'iteration',
        maxIterations: 3,
        loopCondition: '',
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
        title: 'Input',
        description: 'External user or API input variables',
        declaredVariables: [
          { id: `dv-${Date.now()}`, name: 'inputValue', type: 'number', initialValue: 100 },
        ],
        position: { x, y },
      };
    } else if (type === 'http_request') {
      newNode = {
        id,
        type: 'http_request',
        title: 'HTTP Request',
        description: 'Calls an API and stores the response',
        request: {
          method: 'GET',
          url: 'https://api.example.com/items',
          headers: [],
          queryParams: [],
          bodyMode: 'none',
          body: '',
          auth: { mode: 'none' },
          timeoutMs: 10000,
          responseFormat: 'auto',
          responseVariable: 'response',
          mock: { enabled: true, status: 200, body: '{ "ok": true }' },
          failOnHttpError: false,
        },
        position: { x, y },
      };
    } else if (type === 'data_store' || type === 'entity') {
      newNode = {
        id,
        type: 'data_store',
        storageType: 'relational_db',
        title: 'Data Store',
        description: 'Persistent state holder',
        state: {},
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

    commitScene((prev) => ({
      ...prev,
      nodes: [...prev.nodes, newNode],
    }));
    setSelectedNodeId(id);
  };

  const handleUpdateNodePosition = useCallback((nodeId: string, x: number, y: number) => {
    if (!canModify) return;
    commitScene(
      (prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, position: { x, y } } : n)),
      }),
      { coalesceKey: `position:${nodeId}`, coalesceMs: 900 }
    );
  }, [canModify, commitScene]);

  const handleBatchUpdatePositions = useCallback(
    (
      positions: Record<string, { x: number; y: number }>,
      options?: { clearWaypoints?: boolean }
    ) => {
      if (!canModify) return;
      commitScene((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) =>
          positions[n.id] ? { ...n, position: positions[n.id] } : n
        ),
        edges: options?.clearWaypoints
          ? prev.edges.map((edge) => {
              if (!edge.waypoints || edge.waypoints.length === 0) return edge;
              const { waypoints: _waypoints, ...rest } = edge;
              return rest;
            })
          : prev.edges,
      }));
    },
    [canModify, commitScene]
  );

  const handleUpdateNode = (updated: FlowNode) => {
    if (!canModify) return;
    commitScene(
      (prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === updated.id ? updated : n)),
      }),
      { coalesceKey: `node:${updated.id}` }
    );
  };

  const handleDeleteNode = (nodeId: string) => {
    if (!canModify) {
      handleForkCurrentScene();
      return;
    }
    if (isPostHogConfigured) {
      posthog.capture('node_deleted', { scene_id: scene.id, node_id: nodeId });
    }
    commitScene((prev) => ({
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
    if (isPostHogConfigured) {
      posthog.capture('edge_added', { scene_id: scene.id, edge_id: newEdge.id });
    }
    commitScene((prev) => ({
      ...prev,
      edges: [...prev.edges, newEdge],
    }));
  };

  const handleUpdateEdge = (updated: FlowEdge) => {
    if (!canModify) return;
    commitScene(
      (prev) => ({
        ...prev,
        edges: prev.edges.map((e) => (e.id === updated.id ? updated : e)),
      }),
      { coalesceKey: `edge:${updated.id}` }
    );
  };

  const handleUpdateSceneVariables = (next: VariableDeclaration[]) => {
    if (!canModify) return;
    commitScene((prev) => ({
      ...prev,
      variables: next,
    }), { coalesceKey: 'scene:variables' });
  };

  const handleUpdateInvariants = (next: NonNullable<Scene['invariants']>) => {
    if (!canModify) return;
    commitScene((prev) => ({
      ...prev,
      invariants: next,
    }), { coalesceKey: 'scene:invariants' });
  };

  const handleUpdateStateBoundaries = (next: StateBoundaries) => {
    if (!canModify) return;
    commitScene((prev) => ({
      ...prev,
      stateBoundaries: next,
    }), { coalesceKey: 'scene:boundaries' });
  };

  const handleDeleteEdge = (edgeId: string) => {
    if (!canModify) {
      handleForkCurrentScene();
      return;
    }
    if (isPostHogConfigured) {
      posthog.capture('edge_deleted', { scene_id: scene.id, edge_id: edgeId });
    }
    commitScene((prev) => ({
      ...prev,
      edges: prev.edges.filter((e) => e.id !== edgeId),
    }));
    if (selectedEdgeId === edgeId) setSelectedEdgeId(null);
  };

  const handleResetSceneToDefault = () => {
    handleResetSimulation();
    const found = TEMPLATES.find((t) => t.id === scene.id);
    if (found) {
      replaceScene(JSON.parse(JSON.stringify(found)));
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
    }
  };

  const selectedNode = scene.nodes.find((n) => n.id === selectedNodeId) || null;
  const selectedEdge = scene.edges.find((e) => e.id === selectedEdgeId) || null;
  const currentStepRecord = stepRecords[currentStepIndex];
  const failedNodeIds = getFailedNodeIds(stepRecords, currentStepIndex);

  // View: Landing Page
  if (currentView === 'landing') {
    return (
      <>
        <LandingPage
          onOpenSimulator={handleOpenSimulatorFromLanding}
          onOpenAuthModal={handleOpenAuthModal}
          onOpenSimulationsManager={() => setIsSimulationsManagerOpen(true)}
          onNavigateDocs={() => navigate('/docs')}
          onNavigateAbout={() => navigate('/about')}
        />

        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={closeAuthModal}
        />

        <SimulationsManagerModal
          isOpen={isSimulationsManagerOpen}
          activeSceneId={scene.id}
          onClose={() => setIsSimulationsManagerOpen(false)}
          onSelectSimulation={(selected) => {
            handlePause();
            replaceScene(JSON.parse(JSON.stringify(selected)));
            setSelectedNodeId(null);
            setSelectedEdgeId(null);
            navigate(`/simulator/${encodeURIComponent(selected.id)}`);
          }}
          onCreateNewSimulation={() => {
            handleNewBlankScene();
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
          onNavigateHome={() => navigate('/')}
          onOpenSimulator={(templateId) => {
            handleOpenSimulatorFromLanding(templateId);
          }}
          onOpenAuthModal={handleOpenAuthModal}
          onOpenSimulationsManager={() => setIsSimulationsManagerOpen(true)}
        />

        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={closeAuthModal}
        />

        <SimulationsManagerModal
          isOpen={isSimulationsManagerOpen}
          activeSceneId={scene.id}
          onClose={() => setIsSimulationsManagerOpen(false)}
          onSelectSimulation={(selected) => {
            handlePause();
            replaceScene(JSON.parse(JSON.stringify(selected)));
            setSelectedNodeId(null);
            setSelectedEdgeId(null);
            navigate(`/simulator/${encodeURIComponent(selected.id)}`);
          }}
          onCreateNewSimulation={() => {
            handleNewBlankScene();
          }}
          onSimulationDeleted={handleSimulationDeleted}
        />
      </>
    );
  }

  // View: MCP setup guide
  if (currentView === 'mcp') {
    return (
      <>
        <McpPage onOpenAuthModal={handleOpenAuthModal} />
        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={closeAuthModal}
        />
      </>
    );
  }

  // View: Dashboard
  if (currentView === 'dashboard') {
    return (
      <>
        <DashboardPage onOpenAuthModal={handleOpenAuthModal} />
        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={closeAuthModal}
        />
      </>
    );
  }

  // View: Admin dashboard
  if (currentView === 'admin') {
    return (
      <>
        <AdminPage onOpenAuthModal={handleOpenAuthModal} />
        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={closeAuthModal}
        />
      </>
    );
  }

  // View: About Page
  if (currentView === 'about') {
    return (
      <>
        <AboutPage
          onOpenSimulator={handleOpenSimulatorFromLanding}
          onOpenAuthModal={handleOpenAuthModal}
          onNavigateDocs={() => navigate('/docs')}
          onNavigateHome={() => navigate('/')}
        />

        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={closeAuthModal}
        />

        <SimulationsManagerModal
          isOpen={isSimulationsManagerOpen}
          activeSceneId={scene.id}
          onClose={() => setIsSimulationsManagerOpen(false)}
          onSelectSimulation={(selected) => {
            handlePause();
            replaceScene(JSON.parse(JSON.stringify(selected)));
            setSelectedNodeId(null);
            setSelectedEdgeId(null);
            navigate(`/simulator/${encodeURIComponent(selected.id)}`);
          }}
          onCreateNewSimulation={() => {
            handleNewBlankScene();
          }}
          onSimulationDeleted={handleSimulationDeleted}
        />
      </>
    );
  }

  // View: FAQ Page
  if (currentView === 'faq') {
    return (
      <>
        <FaqPage
          onOpenSimulator={handleOpenSimulatorFromLanding}
          onOpenAuthModal={handleOpenAuthModal}
          onNavigateDocs={() => navigate('/docs')}
        />
        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={closeAuthModal}
        />
      </>
    );
  }

  // View: Contact Page
  if (currentView === 'contact') {
    return (
      <>
        <ContactPage onOpenAuthModal={handleOpenAuthModal} />
        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={closeAuthModal}
        />
      </>
    );
  }

  // View: Privacy Policy Page
  if (currentView === 'privacy') {
    return (
      <>
        <PrivacyPage onOpenAuthModal={handleOpenAuthModal} />
        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={closeAuthModal}
        />
      </>
    );
  }

  // View: Terms of Service Page
  if (currentView === 'terms') {
    return (
      <>
        <TermsPage onOpenAuthModal={handleOpenAuthModal} />
        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={closeAuthModal}
        />
      </>
    );
  }

  // View: Interactive Simulator Workspace
  return (
    <div className="flex flex-col h-screen w-screen bg-canvas text-ink overflow-hidden font-sans">
      {simulationError && (
        <div
          role="alert"
          className="fixed top-14 left-1/2 z-[100] flex max-w-[min(90vw,720px)] -translate-x-1/2 items-center gap-3 rounded-lg border border-danger bg-panel px-4 py-3 text-[13px] shadow-lg"
        >
          <span className="min-w-0 flex-1">{simulationError}</span>
          <button
            type="button"
            className="ds-btn ds-btn-sm shrink-0"
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
          <button
            type="button"
            className="ds-icon-btn h-7 w-7 shrink-0"
            aria-label="Dismiss save error"
            onClick={clearSimulationError}
          >
            ×
          </button>
        </div>
      )}
      {/* Top Navigation Bar */}
      <Header
        currentSceneId={scene.id}
        scene={scene}
        canModify={canModify}
        onSelectScene={handleSelectTemplate}
        onOpenJsonModal={() => setIsJsonModalOpen(true)}
        onOpenAiGenerateModal={() => setIsAiGenerateModalOpen(true)}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onOpenSimulationsManager={() => setIsSimulationsManagerOpen(true)}
        onStartRecording={handleStartRecording}
        isRecording={isRecording}
        onResetScene={handleResetSceneToDefault}
        onNewBlankScene={handleNewBlankScene}
        onRenameScene={handleRenameScene}
        onForkScene={handleForkCurrentScene}
        onNavigateLanding={() => navigate('/')}
        onNavigateDocs={() => navigate('/docs')}
        onNavigateAbout={() => navigate('/about')}
         onOpenAuthModal={handleOpenAuthModal}
      />

      {/* Public Viewer Mode Warning Banner – only shows when not signed in */}
      {!canModify && !isAuthenticated && (
        <div className="bg-warn-soft border-b border-[#ecd3a1] px-4 py-2 flex items-center justify-between gap-3 text-[12px] text-warn z-20">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              <strong className="font-medium">Read-only view.</strong> Anyone can run this model and record video. Fork it to edit nodes and rules.
            </span>
          </div>
          <button
            onClick={handleForkCurrentScene}
            className="ds-btn ds-btn-sm ds-btn-primary shrink-0"
          >
            <GitFork className="w-3.5 h-3.5" />
            <span>Fork to edit</span>
          </button>
        </div>
      )}

      {/* Forked Copy Created Banner */}
      {forkNotice && (
        <div className="bg-ok-soft border-b border-[#b7e2cc] px-4 py-2 flex items-center justify-between gap-3 text-[12px] text-ok z-20">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{forkNotice}</span>
          </div>
          <button
            onClick={() => setForkNotice(null)}
            className="ds-icon-btn w-7 h-7 text-ok hover:bg-ok-soft hover:text-ok shrink-0"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Shared Simulation Notification Banner */}
      {sharedLoadedNotice && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 h-10 pl-3 pr-2 bg-panel border border-line rounded-md shadow-lg text-[12px] text-ink">
          <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
          <span>
            Loaded shared simulation: <strong className="font-medium">{sharedLoadedNotice}</strong>
          </span>
          <button
            onClick={() => setSharedLoadedNotice(null)}
            className="ds-icon-btn w-7 h-7 ml-1"
            aria-label="Dismiss"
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
        <main className="flex-1 relative overflow-hidden bg-canvas">
          <FlowCanvas
            scene={scene}
            activeNodeId={activeNodeId}
            activeNodeIds={currentStepRecord?.parallelSteps?.map((visit) => visit.nodeId)}
            isRunFinished={status === 'completed'}
            activeEdgeId={activeEdgeId}
            activeToken={activeToken}
            parallelTokens={parallelTokens}
            liveEntitiesState={liveEntitiesState}
            failedNodeIds={failedNodeIds}
            selectedNodeId={selectedNodeId}
            selectedEdgeId={selectedEdgeId}
            canModify={canModify}
            onSelectNode={(id) => {
              setSelectedNodeId(id);
              setSelectedEdgeId(null);
            }}
            onSelectEdge={(id) => {
              setSelectedEdgeId(id);
              if (id) setSelectedNodeId(null);
            }}
            onUpdateNodePosition={handleUpdateNodePosition}
            onBatchUpdatePositions={handleBatchUpdatePositions}
            onAddEdge={handleAddEdge}
            onUpdateEdge={handleUpdateEdge}
            onDeleteNode={handleDeleteNode}
            onDeleteEdge={handleDeleteEdge}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={handleUndoCanvas}
            onRedo={handleRedoCanvas}
            onOpenShareModal={() => setIsShareModalOpen(true)}
            onForkScene={handleForkCurrentScene}
          />
        </main>

        {/* Right Inspector & State Sidebar */}
        <SidebarRight
          scene={scene}
          selectedNode={selectedNode}
          selectedEdge={selectedEdge}
          liveEntitiesState={liveEntitiesState}
          liveVariables={liveVariables}
          stepRecords={stepRecords}
          currentStepIndex={currentStepIndex}
          simulationStatus={status}
          activeNodeId={activeNodeId}
          canModify={canModify}
          onForkScene={handleForkCurrentScene}
          onSelectNode={(id) => {
            setSelectedNodeId(id);
            setSelectedEdgeId(null);
          }}
          onUpdateNode={handleUpdateNode}
          onDeleteNode={handleDeleteNode}
          onUpdateEdge={handleUpdateEdge}
          onDeleteEdge={handleDeleteEdge}
          onUpdateSceneVariables={handleUpdateSceneVariables}
          onUpdateInvariants={handleUpdateInvariants}
          onUpdateStateBoundaries={handleUpdateStateBoundaries}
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

      {/* Generate with AI Modal */}
      <AiGenerateModal
        isOpen={isAiGenerateModalOpen}
        onClose={() => setIsAiGenerateModalOpen(false)}
        onLoadScene={(loaded) => {
          handlePause();
          replaceScene(loaded);
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
          navigate(`/simulator/${encodeURIComponent(loaded.id)}`);
        }}
      />

      {/* Save / Load JSON Modal */}
      <JsonModal
        scene={scene}
        isOpen={isJsonModalOpen}
        onClose={() => setIsJsonModalOpen(false)}
        onLoadScene={handleImportJsonScene}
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
        onClose={closeAuthModal}
      />

      {/* Simulations Manager Modal */}
      <SimulationsManagerModal
        isOpen={isSimulationsManagerOpen}
        activeSceneId={scene.id}
        onClose={() => setIsSimulationsManagerOpen(false)}
        onSelectSimulation={(selected) => {
          handlePause();
          replaceScene(JSON.parse(JSON.stringify(selected)));
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
          navigate(`/simulator/${encodeURIComponent(selected.id)}`);
        }}
        onCreateNewSimulation={handleNewBlankScene}
        onSimulationDeleted={handleSimulationDeleted}
      />

      {/* Vercel Web Analytics */}
      <Analytics />
    </div>
  );
}
