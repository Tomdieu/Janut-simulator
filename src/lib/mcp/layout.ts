import { computeHorizontalTreeLayout } from '../treeLayout.js';
import type { Scene } from '../../types/flow';
import type { HorizontalTreeLayoutOptions } from '../treeLayout';

/**
 * Compute horizontal tree layout for a scene.
 * Clears waypoints/routing on edges as part of the undoable action,
 * matching the existing canvas behavior.
 */
export function layoutFlow(scene: Scene): {
  positions: Record<string, { x: number; y: number }>;
  layers: string[][];
} {
  const result = computeHorizontalTreeLayout(scene.nodes, scene.edges);
  return {
    positions: result.positions,
    layers: result.layers,
  };
}

/**
 * Same as above but with custom options.
 */
export function layoutFlowWithOptions(
  scene: Scene,
  options: HorizontalTreeLayoutOptions
): {
  positions: Record<string, { x: number; y: number }>;
  layers: string[][];
} {
  const result = computeHorizontalTreeLayout(scene.nodes, scene.edges, options);
  return {
    positions: result.positions,
    layers: result.layers,
  };
}

export type { HorizontalTreeLayoutOptions };
