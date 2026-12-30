import { validateScene } from '../sceneValidation';
import { SimulationCompiler } from '../../engine/simulationEngine';
import type { Scene } from '../../types/flow';

/**
 * Validate a scene using both structural validation (validateScene)
 * and engine-level validation (SimulationCompiler.validateScene).
 */
export function validateFlowScene(scene: unknown): {
  ok: boolean;
  errors: string[];
  warnings: string[];
  scene?: Scene;
} {
  // Step 1: Structural validation
  const structural = validateScene(scene);
  if (!structural.ok) {
    return {
      ok: false,
      errors: structural.errors,
      warnings: [],
      scene: structural.scene as unknown as Scene,
    };
  }

  const typedScene = structural.scene as Scene;
  if (typedScene.nodes.length === 0) {
    return {
      ok: false,
      errors: ['The scene has no nodes yet. Add at least one node before saving.'],
      warnings: [],
      scene: typedScene,
    };
  }

  // Step 2: Engine-level validation (compiler)
  // Engine errors block saving. Warnings do not block saving; they are returned
  // so the model can improve the flow without being stuck.
  const issues = SimulationCompiler.validateScene(typedScene);
  const engineErrors = issues
    .filter((issue: any) => issue.severity === 'error')
    .map((issue: any) => issue.message);
  const warnings = issues
    .filter((issue: any) => issue.severity !== 'error')
    .map((issue: any) => issue.message);

  if (engineErrors.length > 0) {
    return {
      ok: false,
      errors: [...structural.errors, ...engineErrors].slice(0, 20),
      warnings,
      scene: typedScene,
    };
  }

  return { ok: true, errors: [], warnings, scene: typedScene };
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
