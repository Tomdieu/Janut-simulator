import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  Grid,
  LayoutGrid,
  Move,
  Sparkles,
  Share2,
  Undo2,
  Redo2,
} from 'lucide-react';
import {
  Scene,
  FlowNode,
  FlowEdge,
  FlowPort,
  TokenPacketData,
} from '../../types/flow';
import { FlowNodeComponent } from './FlowNodeComponent';
import {
  FlowEdgeComponent,
  getNodePortCoords,
  calculateBezierPath,
} from './FlowEdgeComponent';
import { TokenPacket } from './TokenPacket';

interface FlowCanvasProps {
  scene: Scene;
  activeNodeId: string | null;
  activeNodeIds?: string[];
  /** The simulation run reached its end, so the active node is the last one. */
  isRunFinished?: boolean;
  activeEdgeId: string | null;
  activeToken: TokenPacketData | null;
  parallelTokens?: TokenPacketData[];
  liveEntitiesState: Record<string, Record<string, any>>;
  failedNodeIds?: string[];
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  canModify?: boolean;
  onSelectNode: (id: string | null) => void;
  onSelectEdge: (id: string | null) => void;
  onUpdateNodePosition: (id: string, x: number, y: number) => void;
  onAddEdge: (edge: FlowEdge) => void;
  onDeleteNode: (id: string) => void;
  onDeleteEdge: (id: string) => void;
  onBatchUpdatePositions?: (positions: Record<string, { x: number; y: number }>) => void;
  onOpenShareModal?: () => void;
  onForkScene?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

export const FlowCanvas: React.FC<FlowCanvasProps> = ({
  scene,
  activeNodeId,
  activeNodeIds,
  isRunFinished = false,
  activeEdgeId,
  activeToken,
  parallelTokens,
  liveEntitiesState,
  failedNodeIds,
  selectedNodeId,
  selectedEdgeId,
  canModify = true,
  onSelectNode,
  onSelectEdge,
  onUpdateNodePosition,
  onAddEdge,
  onDeleteNode,
  onDeleteEdge,
  onBatchUpdatePositions,
  onOpenShareModal,
  onForkScene,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Pan and Zoom transform
  const [transform, setTransform] = useState<{ x: number; y: number; zoom: number }>({
    x: 40,
    y: 40,
    zoom: 0.9,
  });

  const [snapToGrid, setSnapToGrid] = useState<boolean>(false);

  // Auto-follow camera: keeps the active node(s) in view while the run plays,
  // so a large diagram stays easy to follow without manual panning.
  const transformRef = useRef(transform);
  useEffect(() => {
    transformRef.current = transform;
  }, [transform]);
  const followRafRef = useRef<number | null>(null);
  const lastFollowKeyRef = useRef<string>('');

  // Dragging Canvas (Panning)
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const panStartRef = useRef<{ x: number; y: number; startX: number; startY: number }>({
    x: 0,
    y: 0,
    startX: 0,
    startY: 0,
  });

  // Dragging Node
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const dragNodeOffsetRef = useRef<{ offsetX: number; offsetY: number }>({
    offsetX: 0,
    offsetY: 0,
  });

  // Connecting Port to Port
  const [connectingState, setConnectingState] = useState<{
    sourceNodeId: string;
    sourcePort: FlowPort;
    currentMouseX: number;
    currentMouseY: number;
  } | null>(null);

  // Animated Token Progress along active edge
  const [tokenProgress, setTokenProgress] = useState<number>(0);

  const hasParallelTokens = Boolean(parallelTokens && parallelTokens.length > 0);

  useEffect(() => {
    if ((!activeToken || !activeEdgeId) && !hasParallelTokens) {
      setTokenProgress(0);
      return;
    }

    setTokenProgress(0);
    let startTime: number | null = null;
    const duration = 1200;
    let animationFrameId: number;

    const animate = (time: number) => {
      if (!startTime) startTime = time;
      const elapsed = time - startTime;
      const p = Math.min(1, elapsed / duration);
      setTokenProgress(p);

      if (p < 1) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    animationFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameId);
  }, [activeToken, activeEdgeId, parallelTokens, hasParallelTokens]);

  // Handle Zoom with mouse wheel. Use a non-passive listener so the page does not scroll.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const zoomFactor = 1.1;
      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      setTransform((prev) => {
        let newZoom = e.deltaY < 0 ? prev.zoom * zoomFactor : prev.zoom / zoomFactor;
        newZoom = Math.min(2.5, Math.max(0.3, newZoom));
        return {
          x: mouseX - ((mouseX - prev.x) * newZoom) / prev.zoom,
          y: mouseY - ((mouseY - prev.y) * newZoom) / prev.zoom,
          zoom: newZoom,
        };
      });
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Canvas Mouse Down: Start Pan or deselect
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.target === containerRef.current || (e.target as HTMLElement).tagName === 'svg') {
      onSelectNode(null);
      onSelectEdge(null);
      setIsPanning(true);
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        startX: transform.x,
        startY: transform.y,
      };
    }
  };

  // Node Mouse Down: Start Node Drag with accurate canvas world coordinates
  const handleNodeMouseDown = (nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    // Pressing a connector starts a wire or does nothing. It must never drag the node.
    if ((e.target as HTMLElement).closest('[data-port]')) return;

    onSelectNode(nodeId);
    onSelectEdge(null);

    // If viewer / read-only mode, allow selecting to inspect, but protect dragging
    if (!canModify) return;

    const node = scene.nodes.find((n) => n.id === nodeId);
    if (!node || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const mouseCanvasX = (e.clientX - rect.left - transform.x) / transform.zoom;
    const mouseCanvasY = (e.clientY - rect.top - transform.y) / transform.zoom;

    setDraggingNodeId(nodeId);
    dragNodeOffsetRef.current = {
      offsetX: mouseCanvasX - node.position.x,
      offsetY: mouseCanvasY - node.position.y,
    };
  };

  // Window-level mouse move to ensure 100% fluid dragging across all axes
  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
      // 1. Panning canvas
      if (isPanning) {
        const dx = e.clientX - panStartRef.current.x;
        const dy = e.clientY - panStartRef.current.y;
        setTransform((prev) => ({
          ...prev,
          x: panStartRef.current.startX + dx,
          y: panStartRef.current.startY + dy,
        }));
        return;
      }

      // 2. Dragging node in free 2D space (all axes X & Y unconstrained!)
      if (draggingNodeId && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const mouseCanvasX = (e.clientX - rect.left - transform.x) / transform.zoom;
        const mouseCanvasY = (e.clientY - rect.top - transform.y) / transform.zoom;

        let newX = mouseCanvasX - dragNodeOffsetRef.current.offsetX;
        let newY = mouseCanvasY - dragNodeOffsetRef.current.offsetY;

        if (snapToGrid) {
          newX = Math.round(newX / 20) * 20;
          newY = Math.round(newY / 20) * 20;
        }

        // Freely update across all axes without boundary clamping
        onUpdateNodePosition(draggingNodeId, Math.round(newX), Math.round(newY));
        return;
      }

      // 3. Dragging connection wire
      if (connectingState && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const canvasX = (e.clientX - rect.left - transform.x) / transform.zoom;
        const canvasY = (e.clientY - rect.top - transform.y) / transform.zoom;

        setConnectingState((prev) =>
          prev ? { ...prev, currentMouseX: canvasX, currentMouseY: canvasY } : null
        );
      }
    };

    // Always clear every drag mode. A single missed mouseup must not leave a node or
    // a connector wire stuck to the pointer.
    const handleWindowMouseUp = () => {
      setIsPanning(false);
      setDraggingNodeId(null);
      setConnectingState(null);
    };

    const handleWindowBlur = () => {
      setIsPanning(false);
      setDraggingNodeId(null);
      setConnectingState(null);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('dragend', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('dragend', handleWindowMouseUp);
    };
  }, [isPanning, draggingNodeId, connectingState, transform, snapToGrid, onUpdateNodePosition]);

  // Double-click or Escape always cancels an active connection wire.
  const cancelConnection = useCallback(() => {
    setConnectingState(null);
    setDraggingNodeId(null);
    setIsPanning(false);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelConnection();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cancelConnection]);

  // Start Connection from Port
  const handleStartConnection = (nodeId: string, port: FlowPort, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canModify) {
      onForkScene?.();
      return;
    }
    const node = scene.nodes.find((n) => n.id === nodeId);
    if (!node) return;

    const sourceCoords = getNodePortCoords(node, port);
    setConnectingState({
      sourceNodeId: nodeId,
      sourcePort: port,
      currentMouseX: sourceCoords.x,
      currentMouseY: sourceCoords.y,
    });
  };

  // Complete Connection at Target Port
  const handleCompleteConnection = (targetNodeId: string, targetPort: FlowPort) => {
    if (!connectingState) return;
    if (connectingState.sourceNodeId === targetNodeId) {
      setConnectingState(null);
      return;
    }

    const exists = scene.edges.some(
      (e) =>
        e.sourceNodeId === connectingState.sourceNodeId &&
        e.sourcePort === connectingState.sourcePort &&
        e.targetNodeId === targetNodeId
    );

    if (!exists) {
      const sourceNode = scene.nodes.find((n) => n.id === connectingState.sourceNodeId);
      const targetNode = scene.nodes.find((n) => n.id === targetNodeId);

      let label = 'flow';
      let isLoopBack = false;

      if (targetNode && sourceNode && targetNode.position.x < sourceNode.position.x) {
        isLoopBack = true;
      }

      if (connectingState.sourcePort === 'out_a') label = 'Branch A';
      if (connectingState.sourcePort === 'out_b') label = 'Branch B';
      if (connectingState.sourcePort === 'loop_continue') label = 'Loop Body';
      if (connectingState.sourcePort === 'loop_exit') label = 'Loop Exit';
      if ((sourceNode?.type === 'process' || sourceNode?.type === 'action') && (sourceNode as any).valueAmount) {
        const prefix = (sourceNode as any).currency || '';
        const unit = sourceNode.unit && sourceNode.unit !== prefix ? ` ${sourceNode.unit}` : '';
        label = `${prefix}${(sourceNode as any).valueAmount}${unit}`;
      }

      const newEdge: FlowEdge = {
        id: `edge-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        sourceNodeId: connectingState.sourceNodeId,
        sourcePort: connectingState.sourcePort,
        targetNodeId,
        targetPort,
        label,
        isLoopBack,
      };

      onAddEdge(newEdge);
    }

    setConnectingState(null);
  };

  // Fit to screen calculation with generous padding so all elements are 100% visible
  const handleFitView = useCallback(() => {
    if (scene.nodes.length === 0 || !containerRef.current) return;
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;

    scene.nodes.forEach((n) => {
      minX = Math.min(minX, n.position.x);
      minY = Math.min(minY, n.position.y);
      maxX = Math.max(maxX, n.position.x + 240);
      maxY = Math.max(maxY, n.position.y + 160);
    });

    const rect = containerRef.current.getBoundingClientRect();
    const contentWidth = Math.max(260, maxX - minX + 100);
    const contentHeight = Math.max(200, maxY - minY + 100);

    const scaleX = (rect.width - 60) / contentWidth;
    const scaleY = (rect.height - 60) / contentHeight;
    const fitZoom = Math.min(1.15, Math.max(0.35, Math.min(scaleX, scaleY)));

    const centerX = (rect.width - contentWidth * fitZoom) / 2 - minX * fitZoom + 50 * fitZoom;
    const centerY = (rect.height - contentHeight * fitZoom) / 2 - minY * fitZoom + 50 * fitZoom;

    setTransform({
      x: Math.round(centerX),
      y: Math.round(centerY),
      zoom: Number(fitZoom.toFixed(2)),
    });
  }, [scene.nodes]);

  // Automatically fit view when switching scene or when loading
  const lastSceneIdRef = useRef<string>(scene.id);
  useEffect(() => {
    if (scene.id !== lastSceneIdRef.current) {
      lastSceneIdRef.current = scene.id;
      const timer = setTimeout(() => {
        handleFitView();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [scene.id, handleFitView]);

  // Initial fit on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      handleFitView();
    }, 120);
    return () => clearTimeout(timer);
  }, []);

  // Reset the follow memory when the scene changes, so the first step of the
  // new scene can move the camera again.
  useEffect(() => {
    lastFollowKeyRef.current = '';
  }, [scene.id]);

  // Follow the active node(s): pan the canvas to bring the active box into view.
  // The pan moves along X and/or Y, whichever axis the flow uses.
  useEffect(() => {
    const activeIds =
      activeNodeIds && activeNodeIds.length > 0
        ? activeNodeIds
        : activeNodeId
        ? [activeNodeId]
        : [];
    if (activeIds.length === 0) return;

    const key = activeIds.join('|');
    if (key === lastFollowKeyRef.current) return;
    lastFollowKeyRef.current = key;

    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const activeNodes = scene.nodes.filter((n) => activeIds.includes(n.id));
    if (activeNodes.length === 0) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    activeNodes.forEach((n) => {
      minX = Math.min(minX, n.position.x);
      minY = Math.min(minY, n.position.y);
      maxX = Math.max(maxX, n.position.x + 240);
      maxY = Math.max(maxY, n.position.y + 160);
    });

    const current = transformRef.current;
    const margin = 56;
    const safeLeft = margin;
    const safeRight = rect.width - margin;
    const safeTop = margin;
    const safeBottom = rect.height - margin;

    const screenLeft = minX * current.zoom + current.x;
    const screenTop = minY * current.zoom + current.y;
    const screenRight = maxX * current.zoom + current.x;
    const screenBottom = maxY * current.zoom + current.y;

    let dx = 0;
    let dy = 0;
    if (screenRight - screenLeft > safeRight - safeLeft) {
      dx = rect.width / 2 - (screenLeft + screenRight) / 2;
    } else if (screenLeft < safeLeft) {
      dx = safeLeft - screenLeft;
    } else if (screenRight > safeRight) {
      dx = safeRight - screenRight;
    }
    if (screenBottom - screenTop > safeBottom - safeTop) {
      dy = rect.height / 2 - (screenTop + screenBottom) / 2;
    } else if (screenTop < safeTop) {
      dy = safeTop - screenTop;
    } else if (screenBottom > safeBottom) {
      dy = safeBottom - screenBottom;
    }

    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;

    const from = { x: current.x, y: current.y };
    const target = { x: current.x + dx, y: current.y + dy };
    const startedAt = performance.now();
    const duration = 450;

    if (followRafRef.current !== null) {
      cancelAnimationFrame(followRafRef.current);
    }

    const step = (now: number) => {
      const p = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setTransform((prev) => ({
        ...prev,
        x: from.x + (target.x - from.x) * eased,
        y: from.y + (target.y - from.y) * eased,
      }));
      if (p < 1) {
        followRafRef.current = requestAnimationFrame(step);
      } else {
        followRafRef.current = null;
      }
    };
    followRafRef.current = requestAnimationFrame(step);
  }, [activeNodeId, activeNodeIds, scene.nodes]);

  // Stop the follow animation on unmount.
  useEffect(() => {
    return () => {
      if (followRafRef.current !== null) {
        cancelAnimationFrame(followRafRef.current);
      }
    };
  }, []);

  // Apply many node moves as one undoable action when the host supports it.
  const applyNodePositions = (moves: Array<{ id: string; x: number; y: number }>) => {
    if (moves.length === 0) return;
    if (onBatchUpdatePositions) {
      const positions: Record<string, { x: number; y: number }> = {};
      moves.forEach(({ id, x, y }) => {
        positions[id] = { x: Math.round(x), y: Math.round(y) };
      });
      onBatchUpdatePositions(positions);
      return;
    }
    moves.forEach(({ id, x, y }) => onUpdateNodePosition(id, Math.round(x), Math.round(y)));
  };

  // Smart 2D Auto-Distribute: organizes nodes on both X & Y axes with generous room
  const handleAutoDistribute = () => {
    if (scene.nodes.length === 0) return;

    // Check if swimlane
    if (scene.swimlanes && scene.swimlanes.length > 0) {
      const moves: Array<{ id: string; x: number; y: number }> = [];
      scene.swimlanes.forEach((lane) => {
        const laneNodes = scene.nodes.filter((n) => n.swimlaneId === lane.id);
        laneNodes.forEach((n, idx) => {
          moves.push({ id: n.id, x: 60 + idx * 300, y: lane.y + 40 });
        });
      });
      applyNodePositions(moves);
      setTimeout(handleFitView, 60);
      return;
    }

    // Default multi-row 2D layout with comfortable stride
    const cols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(scene.nodes.length * 1.2))));
    const moves = scene.nodes.map((node, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      return { id: node.id, x: 60 + col * 320, y: 60 + row * 220 };
    });
    applyNodePositions(moves);

    setTimeout(handleFitView, 60);
  };

  // Expand or shrink spacing between all nodes independently on X and Y axes
  const handleExpandSpacing = (factorX: number, factorY: number = factorX) => {
    if (scene.nodes.length === 0) return;
    const centerX = scene.nodes.reduce((acc, n) => acc + n.position.x, 0) / scene.nodes.length;
    const centerY = scene.nodes.reduce((acc, n) => acc + n.position.y, 0) / scene.nodes.length;

    applyNodePositions(
      scene.nodes.map((n) => {
        const dx = n.position.x - centerX;
        const dy = n.position.y - centerY;
        return {
          id: n.id,
          x: centerX + dx * factorX,
          y: centerY + dy * factorY,
        };
      })
    );
  };

  const handleResetZoom = () => {
    setTransform({ x: 40, y: 40, zoom: 0.9 });
  };

  // Find active edge path for token animation
  const activeEdge = scene.edges.find((e) => e.id === activeEdgeId);
  const activeSourceNode = activeEdge
    ? scene.nodes.find((n) => n.id === activeEdge.sourceNodeId)
    : undefined;
  const activeTargetNode = activeEdge
    ? scene.nodes.find((n) => n.id === activeEdge.targetNodeId)
    : undefined;

  let activeEdgePathD = '';
  if (activeEdge && activeSourceNode && activeTargetNode) {
    const sPos = getNodePortCoords(activeSourceNode, activeEdge.sourcePort);
    const tPos = getNodePortCoords(activeTargetNode, activeEdge.targetPort);
    const isLoop = activeEdge.isLoopBack || tPos.x < sPos.x;
    activeEdgePathD = calculateBezierPath(sPos, tPos, isLoop).d;
  }

  // Tokens that fly at the same time for a parallel step (for example, the two
  // fork branches of a bank transfer).
  const parallelRenderTokens: { token: TokenPacketData; pathD: string }[] = [];
  if (hasParallelTokens && parallelTokens) {
    parallelTokens.forEach((token) => {
      if (!token.edgeId) return;
      const edge = scene.edges.find((e) => e.id === token.edgeId);
      if (!edge) return;
      const sourceNode = scene.nodes.find((n) => n.id === edge.sourceNodeId);
      const targetNode = scene.nodes.find((n) => n.id === edge.targetNodeId);
      if (!sourceNode || !targetNode) return;
      const sPos = getNodePortCoords(sourceNode, edge.sourcePort);
      const tPos = getNodePortCoords(targetNode, edge.targetPort);
      const isLoop = edge.isLoopBack || tPos.x < sPos.x;
      parallelRenderTokens.push({
        token,
        pathD: calculateBezierPath(sPos, tPos, isLoop).d,
      });
    });
  }

  const activeNodeSet = new Set<string>(
    activeNodeIds && activeNodeIds.length > 0
      ? activeNodeIds
      : activeNodeId
      ? [activeNodeId]
      : []
  );
  const activeEdgeSet = new Set<string>();
  if (activeEdgeId) activeEdgeSet.add(activeEdgeId);
  parallelRenderTokens.forEach((item) => {
    if (item.token.edgeId) activeEdgeSet.add(item.token.edgeId);
  });

  // Temporary wire path when dragging from port
  let tempWirePathD = '';
  if (connectingState) {
    const sourceNode = scene.nodes.find((n) => n.id === connectingState.sourceNodeId);
    if (sourceNode) {
      const sPos = getNodePortCoords(sourceNode, connectingState.sourcePort);
      const isLoop = connectingState.currentMouseX < sPos.x;
      tempWirePathD = calculateBezierPath(
        sPos,
        {
          x: connectingState.currentMouseX,
          y: connectingState.currentMouseY,
        },
        isLoop
      ).d;
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none bg-canvas cursor-default"
      onMouseDown={handleCanvasMouseDown}
      onDoubleClick={cancelConnection}
    >
      {/* Background SVG Grid Pattern */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        <defs>
          <pattern
            id="canvas-grid"
            width={30 * transform.zoom}
            height={30 * transform.zoom}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${transform.x}, ${transform.y})`}
          >
            <circle cx="1" cy="1" r="1" fill="#c9c9cf" opacity="0.9" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#canvas-grid)" />
      </svg>

      {/* Swimlane Background Bands & Lane Dividers */}
      {scene.swimlanes && scene.swimlanes.length > 0 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})`,
            transformOrigin: '0 0',
          }}
        >
          {scene.swimlanes.map((lane) => {
            const activeNode = scene.nodes.find((n) => n.id === activeNodeId);
            const isLaneActive = activeNode?.swimlaneId === lane.id;

            return (
              <div
                key={lane.id}
                style={{
                  top: `${lane.y}px`,
                  height: `${lane.height}px`,
                  width: '3200px',
                }}
                className={`absolute border-y transition-colors duration-300 ${
                  isLaneActive
                    ? 'bg-accent-soft/50 border-accent/40'
                    : 'bg-panel/50 border-line'
                }`}
              >
                <div className="sticky left-4 top-2 inline-flex items-center gap-2 px-2.5 h-7 rounded-md text-[11.5px] font-medium bg-panel border border-line text-ink shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: lane.color }} />
                  <span>{lane.name}</span>
                  <span className="text-[10.5px] text-muted font-normal">{lane.role}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SVG Layer for Edges, Connecting Wire, and Animated Tokens */}
      <svg
        className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
        style={{
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})`,
          transformOrigin: '0 0',
        }}
      >
        {scene.edges.map((edge) => {
          const sourceNode = scene.nodes.find((n) => n.id === edge.sourceNodeId);
          const targetNode = scene.nodes.find((n) => n.id === edge.targetNodeId);
          const isEdgeActive = activeEdgeSet.has(edge.id);
          const isEdgeSelected = edge.id === selectedEdgeId;

          return (
            <FlowEdgeComponent
              key={edge.id}
              edge={edge}
              sourceNode={sourceNode}
              targetNode={targetNode}
              isActive={isEdgeActive}
              isSelected={isEdgeSelected}
              onSelectEdge={onSelectEdge}
              onDeleteEdge={onDeleteEdge}
            />
          );
        })}

        {connectingState && tempWirePathD && (
          <path
            d={tempWirePathD}
            fill="none"
            stroke="#0b6cf0"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
        )}

        {parallelRenderTokens.length > 0
          ? parallelRenderTokens.map((item, index) => (
              <TokenPacket
                key={`${item.token.edgeId}-${index}`}
                token={item.token}
                pathD={item.pathD}
                progress={tokenProgress}
              />
            ))
          : activeToken &&
            activeEdgePathD && (
              <TokenPacket
                token={activeToken}
                pathD={activeEdgePathD}
                progress={tokenProgress}
              />
            )}
      </svg>

      {/* HTML Layer for Flow Nodes (Movable across all axes freely!) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})`,
          transformOrigin: '0 0',
        }}
      >
        <div className="relative pointer-events-auto">
          {scene.nodes.map((node) => {
            const isNodeActive = activeNodeSet.has(node.id);
            const isNodeSelected = node.id === selectedNodeId;
            const hasError = Boolean(failedNodeIds?.includes(node.id));
            const liveState = liveEntitiesState[node.id];

            return (
              <FlowNodeComponent
                key={node.id}
                node={node}
                isActive={isNodeActive}
                isFinished={isRunFinished && isNodeActive}
                isSelected={isNodeSelected}
                hasError={hasError}
                canModify={canModify}
                onForkScene={onForkScene}
                liveState={liveState}
                onSelect={onSelectNode}
                onDelete={onDeleteNode}
                onStartConnection={handleStartConnection}
                onCompleteConnection={handleCompleteConnection}
                onMouseDown={handleNodeMouseDown}
              />
            );
          })}
        </div>
      </div>

      {/* Floating Canvas Controls (Bottom Left) */}
      <div className="absolute bottom-4 left-4 z-20 flex items-center gap-0.5 p-1 bg-panel border border-line rounded-lg shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_20px_-8px_rgba(0,0,0,0.12)]">
        <button
          title="Undo (Ctrl+Z)"
          aria-label="Undo canvas change"
          disabled={!canModify || !canUndo || !onUndo}
          onClick={() => onUndo?.()}
          className="ds-icon-btn w-7 h-7 disabled:opacity-35 disabled:pointer-events-none"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo canvas change"
          disabled={!canModify || !canRedo || !onRedo}
          onClick={() => onRedo?.()}
          className="ds-icon-btn w-7 h-7 disabled:opacity-35 disabled:pointer-events-none"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-line mx-1" />

        <button
          title="Zoom In"
          onClick={() =>
            setTransform((prev) => ({
              ...prev,
              zoom: Math.min(2.5, prev.zoom * 1.15),
            }))
          }
          className="ds-icon-btn w-7 h-7"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          title="Zoom Out"
          onClick={() =>
            setTransform((prev) => ({
              ...prev,
              zoom: Math.max(0.3, prev.zoom / 1.15),
            }))
          }
          className="ds-icon-btn w-7 h-7"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          title="Fit All in View"
          onClick={handleFitView}
          className="ds-icon-btn w-7 h-7"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <button
          title="Reset View"
          onClick={handleResetZoom}
          className="ds-icon-btn w-7 h-7"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-line mx-1" />

        <button
          title="Auto-arrange 2D layout"
          onClick={handleAutoDistribute}
          className="ds-icon-btn w-7 h-7"
        >
          <LayoutGrid className="w-3.5 h-3.5" />
        </button>

        <button
          title="Expand spacing on both axes"
          onClick={() => handleExpandSpacing(1.25, 1.25)}
          className="px-1.5 h-7 text-[10.5px] font-mono text-muted hover:text-ink hover:bg-inset rounded-md transition-colors"
        >
          +Space
        </button>

        <button
          title="Expand horizontal spacing"
          onClick={() => handleExpandSpacing(1.3, 1.0)}
          className="px-1.5 h-7 text-[10.5px] font-mono text-muted hover:text-ink hover:bg-inset rounded-md transition-colors"
        >
          +X
        </button>

        <button
          title="Expand vertical spacing"
          onClick={() => handleExpandSpacing(1.0, 1.3)}
          className="px-1.5 h-7 text-[10.5px] font-mono text-muted hover:text-ink hover:bg-inset rounded-md transition-colors"
        >
          +Y
        </button>

        <button
          title="Compact spacing"
          onClick={() => handleExpandSpacing(0.85, 0.85)}
          className="px-1.5 h-7 text-[10.5px] font-mono text-muted hover:text-ink hover:bg-inset rounded-md transition-colors"
        >
          -Space
        </button>

        <div className="w-px h-4 bg-line mx-1" />

        <button
          title={snapToGrid ? 'Snap to grid: on' : 'Snap to grid: off'}
          onClick={() => setSnapToGrid(!snapToGrid)}
          data-active={snapToGrid}
          className="ds-icon-btn w-7 h-7"
        >
          <Grid className="w-3.5 h-3.5" />
        </button>

        <span className="text-[11px] font-mono text-muted px-2 tabular-nums">
          {Math.round(transform.zoom * 100)}%
        </span>

        {onOpenShareModal && (
          <>
            <div className="w-px h-4 bg-line mx-1" />
            <button
              title="Share simulation link"
              onClick={onOpenShareModal}
              className="ds-icon-btn w-7 h-7"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
