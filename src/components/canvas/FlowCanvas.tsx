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
  activeEdgeId: string | null;
  activeToken: TokenPacketData | null;
  liveEntitiesState: Record<string, Record<string, any>>;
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
}

export const FlowCanvas: React.FC<FlowCanvasProps> = ({
  scene,
  activeNodeId,
  activeEdgeId,
  activeToken,
  liveEntitiesState,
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
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Pan and Zoom transform
  const [transform, setTransform] = useState<{ x: number; y: number; zoom: number }>({
    x: 40,
    y: 40,
    zoom: 0.9,
  });

  const [snapToGrid, setSnapToGrid] = useState<boolean>(false);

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

  useEffect(() => {
    if (!activeToken || !activeEdgeId) {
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
  }, [activeToken, activeEdgeId]);

  // Handle Zoom with mouse wheel
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = 1.1;
    let newZoom = e.deltaY < 0 ? transform.zoom * zoomFactor : transform.zoom / zoomFactor;
    newZoom = Math.min(2.5, Math.max(0.3, newZoom));

    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const newX = mouseX - ((mouseX - transform.x) * newZoom) / transform.zoom;
      const newY = mouseY - ((mouseY - transform.y) * newZoom) / transform.zoom;

      setTransform({ x: newX, y: newY, zoom: newZoom });
    }
  };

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

    const handleWindowMouseUp = () => {
      setIsPanning(false);
      setDraggingNodeId(null);
      if (connectingState) {
        setConnectingState(null);
      }
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [isPanning, draggingNodeId, connectingState, transform, snapToGrid, onUpdateNodePosition]);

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
        label = `$${(sourceNode as any).valueAmount}`;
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

  // Smart 2D Auto-Distribute: organizes nodes on both X & Y axes with generous room
  const handleAutoDistribute = () => {
    if (scene.nodes.length === 0) return;

    // Check if swimlane
    if (scene.swimlanes && scene.swimlanes.length > 0) {
      scene.swimlanes.forEach((lane) => {
        const laneNodes = scene.nodes.filter((n) => n.swimlaneId === lane.id);
        laneNodes.forEach((n, idx) => {
          onUpdateNodePosition(n.id, 60 + idx * 300, lane.y + 40);
        });
      });
      setTimeout(handleFitView, 60);
      return;
    }

    // Default multi-row 2D layout with comfortable stride
    const cols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(scene.nodes.length * 1.2))));
    scene.nodes.forEach((node, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const newX = 60 + col * 320;
      const newY = 60 + row * 220;
      onUpdateNodePosition(node.id, newX, newY);
    });

    setTimeout(handleFitView, 60);
  };

  // Expand or shrink spacing between all nodes independently on X and Y axes
  const handleExpandSpacing = (factorX: number, factorY: number = factorX) => {
    if (scene.nodes.length === 0) return;
    const centerX = scene.nodes.reduce((acc, n) => acc + n.position.x, 0) / scene.nodes.length;
    const centerY = scene.nodes.reduce((acc, n) => acc + n.position.y, 0) / scene.nodes.length;

    scene.nodes.forEach((n) => {
      const dx = n.position.x - centerX;
      const dy = n.position.y - centerY;
      onUpdateNodePosition(
        n.id,
        Math.round(centerX + dx * factorX),
        Math.round(centerY + dy * factorY)
      );
    });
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
      className="relative w-full h-full overflow-hidden select-none bg-slate-950 cursor-default"
      onWheel={handleWheel}
      onMouseDown={handleCanvasMouseDown}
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
            <circle cx="1" cy="1" r="1" fill="#334155" opacity="0.4" />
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
                    ? 'bg-slate-900/50 border-sky-500/60 shadow-inner'
                    : 'bg-slate-950/40 border-slate-800/60'
                }`}
              >
                <div
                  className="sticky left-4 top-2 inline-flex items-center gap-2 px-3 py-1 rounded-md text-xs font-semibold backdrop-blur-md border shadow-md"
                  style={{
                    backgroundColor: `${lane.color}20`,
                    borderColor: `${lane.color}70`,
                    color: lane.color,
                  }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: lane.color }} />
                  <span>{lane.name}</span>
                  <span className="text-[10px] text-slate-400 font-normal">({lane.role})</span>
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
          const isEdgeActive = edge.id === activeEdgeId;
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
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            className="animate-pulse"
          />
        )}

        {activeToken && activeEdgePathD && (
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
            const isNodeActive = node.id === activeNodeId;
            const isNodeSelected = node.id === selectedNodeId;
            const liveState = liveEntitiesState[node.id];

            return (
              <FlowNodeComponent
                key={node.id}
                node={node}
                isActive={isNodeActive}
                isSelected={isNodeSelected}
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
      <div className="absolute bottom-5 left-5 z-20 flex items-center gap-1.5 p-1.5 bg-slate-900/90 border border-slate-800 rounded-lg shadow-xl backdrop-blur-md">
        <button
          title="Zoom In"
          onClick={() =>
            setTransform((prev) => ({
              ...prev,
              zoom: Math.min(2.5, prev.zoom * 1.15),
            }))
          }
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          title="Zoom Out"
          onClick={() =>
            setTransform((prev) => ({
              ...prev,
              zoom: Math.max(0.3, prev.zoom / 1.15),
            }))
          }
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          title="Fit All in View"
          onClick={handleFitView}
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button
          title="Reset View"
          onClick={handleResetZoom}
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-slate-700 mx-1" />

        {/* Auto-distribute & 2D space nodes cleanly */}
        <button
          title="Auto-Arrange 2D Layout (Spread across all axes)"
          onClick={handleAutoDistribute}
          className="p-1.5 text-slate-300 hover:text-sky-300 hover:bg-slate-800 rounded transition-colors flex items-center gap-1"
        >
          <LayoutGrid className="w-4 h-4" />
        </button>

        {/* 2D Spacing Controls */}
        <button
          title="Expand 2D Spacing (+Space on both X & Y)"
          onClick={() => handleExpandSpacing(1.25, 1.25)}
          className="px-2 py-1 text-[10px] font-mono text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors"
        >
          +Space
        </button>

        <button
          title="Expand Horizontal Spacing (+X)"
          onClick={() => handleExpandSpacing(1.3, 1.0)}
          className="px-2 py-1 text-[10px] font-mono text-slate-300 hover:text-sky-300 hover:bg-slate-800 rounded transition-colors"
        >
          +X
        </button>

        <button
          title="Expand Vertical Spacing (+Y)"
          onClick={() => handleExpandSpacing(1.0, 1.3)}
          className="px-2 py-1 text-[10px] font-mono text-slate-300 hover:text-sky-300 hover:bg-slate-800 rounded transition-colors"
        >
          +Y
        </button>

        <button
          title="Compact Spacing (-Space)"
          onClick={() => handleExpandSpacing(0.85, 0.85)}
          className="px-2 py-1 text-[10px] font-mono text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
        >
          -Space
        </button>

        <div className="w-px h-4 bg-slate-700 mx-1" />

        <button
          title={snapToGrid ? 'Snap to Grid: ON' : 'Snap to Grid: OFF'}
          onClick={() => setSnapToGrid(!snapToGrid)}
          className={`p-1.5 rounded transition-colors ${
            snapToGrid
              ? 'text-sky-400 bg-sky-950/60 border border-sky-800/60'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Grid className="w-4 h-4" />
        </button>

        <span className="text-[11px] font-mono text-slate-400 px-2 tabular-nums">
          {Math.round(transform.zoom * 100)}%
        </span>

        {onOpenShareModal && (
          <>
            <div className="w-px h-4 bg-slate-700 mx-1" />
            <button
              title="Share Simulation Link"
              onClick={onOpenShareModal}
              className="p-1.5 text-sky-400 hover:text-sky-200 hover:bg-sky-950/70 border border-sky-800/50 rounded transition-colors flex items-center gap-1"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
