import { validateScene } from '../sceneValidation.js';
import { SimulationCompiler } from '../../engine/simulationEngine.js';
import type { Scene } from '../../types/flow';

/**
 * Validate a scene using both structural validation (validateScene)
 * and engine-level validation (SimulationCompiler.validateScene).
 */
export function validateFlowScene(scene: unknown): { ok: boolean; errors: string[]; scene?: Scene } {
  // Step 1: Structural validation
  const structural = validateScene(scene);
  if (!structural.ok) {
    return { ok: false, errors: structural.errors, scene: structural.scene as unknown as Scene };
  }

  const typedScene = structural.scene as Scene;

  // Step 2: Engine-level validation (compiler)
  // This checks things like decision rules, HTTP config, data store state, etc.
  const issues = SimulationCompiler.validateScene(typedScene);
  const engineErrors = issues.map((issue: any) => issue.message);

  if (engineErrors.length > 0) {
    return {
      ok: false,
      errors: [...structural.errors, ...engineErrors].slice(0, 20),
      scene: typedScene,
    };
  }

  return { ok: true, errors: [], scene: typedScene };
}

/**
 * Compile a scene step records without executing HTTP requests.
 * (Uses compileScene which skips http-task items.)
 */
export function compileSceneSteps(scene: Scene): any[] {
  // compileScene already skips http-task items
  return SimulationCompiler.compileScene(scene);
}

/**
 * Compile a scene step records AND perform HTTP requests.
 * Use with forceMock: true to avoid real network calls.
 */
export async function compileSceneAsyncSteps(
  scene: Scene,
  options: { forceMock?: boolean } = { forceMock: true }
): Promise<any[]> {
  return SimulationCompiler.compileSceneAsync(scene, options);
}

export type { Scene };
