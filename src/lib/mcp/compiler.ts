import { SimulationCompiler } from '../../engine/simulationEngine.js';
import type { Scene } from '../../types/flow';

// Compile a scene step records without executing HTTP requests.
// HTTP nodes appear as preview steps only.
export function compileSceneSteps(scene: Scene): any[] {
  return SimulationCompiler.compileScene(scene);
}

// Compile a scene step records AND perform HTTP requests.
// By default (forceMock: true), HTTP nodes return mock responses
// and do not make real network calls.
// Set forceMock: false only for testing the transport layer.
export async function compileSceneAsyncSteps(
  scene: Scene,
  options: { forceMock?: boolean } = { forceMock: true }
): Promise<any[]> {
  return SimulationCompiler.compileSceneAsync(scene, options);
}

/**
 * Check if a scene has any HTTP request nodes.
 */
export function hasHttpNodes(scene: Scene): boolean {
  return SimulationCompiler.hasHttpNodes(scene);
}

export type { Scene };
