import type { FlowEdge, FlowNode } from '../types/flow';

export interface HorizontalTreeLayoutOptions {
  originX?: number;
  originY?: number;
  nodeWidth?: number;
  nodeHeight?: number;
  horizontalGap?: number;
  verticalGap?: number;
}

export interface HorizontalTreeLayoutResult {
  positions: Record<string, { x: number; y: number }>;
  /** Node ids grouped into left-to-right columns. */
  layers: string[][];
}

export const HORIZONTAL_TREE_LAYOUT_DEFAULTS = {
  originX: 60,
  originY: 60,
  nodeWidth: 230,
  nodeHeight: 130,
  horizontalGap: 150,
  verticalGap: 100,
} as const;

/**
 * Arrange a flowchart as a left-to-right tree:
 * - sources (start nodes) land in the leftmost column
 * - sinks (end nodes) align in the rightmost column
 * - nodes are spaced by column and row so connectors have room
 * - barycenter sweeps reduce edge crossings within each column
 */
export function computeHorizontalTreeLayout(
  nodes: FlowNode[],
  edges: FlowEdge[],
  options: HorizontalTreeLayoutOptions = {}
): HorizontalTreeLayoutResult {
  const originX = options.originX ?? HORIZONTAL_TREE_LAYOUT_DEFAULTS.originX;
  const originY = options.originY ?? HORIZONTAL_TREE_LAYOUT_DEFAULTS.originY;
  const nodeWidth = options.nodeWidth ?? HORIZONTAL_TREE_LAYOUT_DEFAULTS.nodeWidth;
  const nodeHeight = options.nodeHeight ?? HORIZONTAL_TREE_LAYOUT_DEFAULTS.nodeHeight;
  const horizontalGap = options.horizontalGap ?? HORIZONTAL_TREE_LAYOUT_DEFAULTS.horizontalGap;
  const verticalGap = options.verticalGap ?? HORIZONTAL_TREE_LAYOUT_DEFAULTS.verticalGap;

  if (nodes.length === 0) {
    return { positions: {}, layers: [] };
  }

  const nodeIds = new Set(nodes.map((node) => node.id));
  const originalIndex = new Map(nodes.map((node, index) => [node.id, index]));

  // Ignore loop-back edges for layering so cycles do not push nodes around.
  const candidateEdges = edges.filter(
    (edge) =>
      !edge.isLoopBack &&
      edge.sourceNodeId !== edge.targetNodeId &&
      nodeIds.has(edge.sourceNodeId) &&
      nodeIds.has(edge.targetNodeId)
  );

  // Remove any remaining back edges (cycles not marked as loop-back) with DFS.
  const outgoingCandidates = new Map<string, number[]>();
  nodes.forEach((node) => outgoingCandidates.set(node.id, []));
  candidateEdges.forEach((edge, index) => {
    outgoingCandidates.get(edge.sourceNodeId)!.push(index);
  });

  const visitState = new Map<string, 0 | 1 | 2>();
  const removedEdges = new Set<number>();

  const visit = (nodeId: string) => {
    visitState.set(nodeId, 1);
    for (const edgeIndex of outgoingCandidates.get(nodeId) || []) {
      const targetId = candidateEdges[edgeIndex].targetNodeId;
      const state = visitState.get(targetId) || 0;
      if (state === 1) {
        removedEdges.add(edgeIndex);
      } else if (state === 0) {
        visit(targetId);
      }
    }
    visitState.set(nodeId, 2);
  };

  nodes.forEach((node) => {
    if ((visitState.get(node.id) || 0) === 0) visit(node.id);
  });

  // Deduplicate edges between the same two nodes for layout purposes.
  const outgoing = new Map<string, string[]>();
  const incoming = new Map<string, string[]>();
  nodes.forEach((node) => {
    outgoing.set(node.id, []);
    incoming.set(node.id, []);
  });
  const seenPairs = new Set<string>();
  candidateEdges.forEach((edge, index) => {
    if (removedEdges.has(index)) return;
    const pairKey = `${edge.sourceNodeId}\u0000${edge.targetNodeId}`;
    if (seenPairs.has(pairKey)) return;
    seenPairs.add(pairKey);
    outgoing.get(edge.sourceNodeId)!.push(edge.targetNodeId);
    incoming.get(edge.targetNodeId)!.push(edge.sourceNodeId);
  });

  // Longest-path layering from left to right.
  const rank = new Map<string, number>();
  const indegree = new Map<string, number>();
  nodes.forEach((node) => {
    rank.set(node.id, 0);
    indegree.set(node.id, incoming.get(node.id)!.length);
  });

  const queue = nodes
    .filter((node) => (indegree.get(node.id) || 0) === 0)
    .map((node) => node.id);
  const processed = new Set<string>();
  while (queue.length > 0) {
    const nodeId = queue.shift()!;
    processed.add(nodeId);
    const nextRank = (rank.get(nodeId) || 0) + 1;
    for (const targetId of outgoing.get(nodeId) || []) {
      if (nextRank > (rank.get(targetId) || 0)) {
        rank.set(targetId, nextRank);
      }
      const remaining = (indegree.get(targetId) || 0) - 1;
      indegree.set(targetId, remaining);
      if (remaining === 0) queue.push(targetId);
    }
  }
  // Safety net if an unexpected cycle slipped through.
  nodes.forEach((node) => {
    if (!processed.has(node.id)) rank.set(node.id, rank.get(node.id) || 0);
  });

  let maxRank = 0;
  rank.forEach((value) => {
    if (value > maxRank) maxRank = value;
  });

  // Keep every sink (end node) on the rightmost column.
  nodes.forEach((node) => {
    const hasIncoming = incoming.get(node.id)!.length > 0;
    const hasOutgoing = outgoing.get(node.id)!.length > 0;
    if (hasIncoming && !hasOutgoing) {
      rank.set(node.id, maxRank);
    }
  });

  const layers: string[][] = Array.from({ length: maxRank + 1 }, () => []);
  nodes.forEach((node) => {
    layers[rank.get(node.id) || 0].push(node.id);
  });

  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  layers.forEach((layer) => {
    layer.sort((a, b) => {
      const nodeA = nodeById.get(a)!;
      const nodeB = nodeById.get(b)!;
      if (nodeA.position.y !== nodeB.position.y) {
        return nodeA.position.y - nodeB.position.y;
      }
      if (nodeA.position.x !== nodeB.position.x) {
        return nodeA.position.x - nodeB.position.x;
      }
      return (originalIndex.get(a) || 0) - (originalIndex.get(b) || 0);
    });
  });

  const reorderLayer = (
    layer: string[],
    neighborIndex: Map<string, number>,
    neighbors: Map<string, string[]>
  ) => {
    const maxNeighborIndex = Math.max(-1, ...Array.from(neighborIndex.values()));
    const scaledFallbackStep =
      layer.length > 0 ? Math.max(1, (maxNeighborIndex + 1) / layer.length) : 1;
    const currentIndex = new Map(layer.map((id, index) => [id, index]));
    const keys = new Map<string, number>();
    layer.forEach((id, index) => {
      const linked = (neighbors.get(id) || []).filter((neighbor) =>
        neighborIndex.has(neighbor)
      );
      if (linked.length > 0) {
        const sum = linked.reduce(
          (total, neighbor) => total + (neighborIndex.get(neighbor) || 0),
          0
        );
        keys.set(id, sum / linked.length);
      } else {
        keys.set(id, index * scaledFallbackStep);
      }
    });
    layer.sort((a, b) => {
      const diff = (keys.get(a) || 0) - (keys.get(b) || 0);
      if (Math.abs(diff) > 1e-6) return diff;
      return (currentIndex.get(a) || 0) - (currentIndex.get(b) || 0);
    });
  };

  // Reduce crossings by pulling nodes toward the average position of their
  // neighbors, alternating forward and backward sweeps.
  for (let iteration = 0; iteration < 4; iteration += 1) {
    for (let layerIndex = 1; layerIndex < layers.length; layerIndex += 1) {
      const previous = layers[layerIndex - 1];
      const neighborIndex = new Map(previous.map((id, index) => [id, index]));
      reorderLayer(layers[layerIndex], neighborIndex, incoming);
    }
    for (let layerIndex = layers.length - 2; layerIndex >= 0; layerIndex -= 1) {
      const next = layers[layerIndex + 1];
      const neighborIndex = new Map(next.map((id, index) => [id, index]));
      reorderLayer(layers[layerIndex], neighborIndex, outgoing);
    }
  }

  const horizontalStep = nodeWidth + horizontalGap;
  const verticalStep = nodeHeight + verticalGap;
  const maxLayerSize = Math.max(1, ...layers.map((layer) => layer.length));
  const maxLayerHeight =
    maxLayerSize * nodeHeight + (maxLayerSize - 1) * verticalGap;
  const centerY = originY + maxLayerHeight / 2;

  const positions: Record<string, { x: number; y: number }> = {};
  layers.forEach((layer, layerIndex) => {
    const layerHeight =
      layer.length * nodeHeight + Math.max(0, layer.length - 1) * verticalGap;
    const startY = centerY - layerHeight / 2;
    layer.forEach((nodeId, rowIndex) => {
      positions[nodeId] = {
        x: Math.round(originX + layerIndex * horizontalStep),
        y: Math.round(startY + rowIndex * verticalStep),
      };
    });
  });

  return { positions, layers };
}
