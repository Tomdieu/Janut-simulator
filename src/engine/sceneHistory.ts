import { Scene } from '../types/flow';

export interface SceneHistoryState {
  past: Scene[];
  present: Scene;
  future: Scene[];
  /** Identifies the last coalesced edit session (for example a node drag). */
  coalesceKey?: string;
  lastCommitAt: number;
}

export interface SceneHistoryCommitOptions {
  /** Consecutive commits with the same key inside the window become one undo step. */
  coalesceKey?: string;
  coalesceMs?: number;
  now?: number;
}

export const MAX_SCENE_HISTORY = 100;

const DEFAULT_COALESCE_MS = 800;

export const cloneScene = (scene: Scene): Scene => JSON.parse(JSON.stringify(scene));

export const createSceneHistory = (scene: Scene): SceneHistoryState => ({
  past: [],
  present: cloneScene(scene),
  future: [],
  coalesceKey: undefined,
  lastCommitAt: 0,
});

export const resetSceneHistory = (nextScene: Scene): SceneHistoryState =>
  createSceneHistory(nextScene);

export const canUndoSceneHistory = (state: SceneHistoryState): boolean => state.past.length > 0;

export const canRedoSceneHistory = (state: SceneHistoryState): boolean => state.future.length > 0;

export const commitSceneHistory = (
  state: SceneHistoryState,
  updater: Scene | ((prev: Scene) => Scene),
  options: SceneHistoryCommitOptions = {}
): SceneHistoryState => {
  const nextScene =
    typeof updater === 'function' ? (updater as (prev: Scene) => Scene)(state.present) : updater;
  if (!nextScene || nextScene === state.present) return state;

  const now = options.now ?? Date.now();
  const coalesceKey = options.coalesceKey;
  const coalesceMs = options.coalesceMs ?? DEFAULT_COALESCE_MS;

  if (
    coalesceKey &&
    state.coalesceKey === coalesceKey &&
    state.past.length > 0 &&
    now - state.lastCommitAt <= coalesceMs
  ) {
    return {
      ...state,
      present: cloneScene(nextScene),
      future: [],
      lastCommitAt: now,
    };
  }

  return {
    past: [...state.past, cloneScene(state.present)].slice(-MAX_SCENE_HISTORY),
    present: cloneScene(nextScene),
    future: [],
    coalesceKey,
    lastCommitAt: now,
  };
};

export const undoSceneHistory = (state: SceneHistoryState): SceneHistoryState => {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: cloneScene(previous),
    future: [cloneScene(state.present), ...state.future].slice(0, MAX_SCENE_HISTORY),
    coalesceKey: undefined,
    lastCommitAt: 0,
  };
};

export const redoSceneHistory = (state: SceneHistoryState): SceneHistoryState => {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  return {
    past: [...state.past, cloneScene(state.present)].slice(-MAX_SCENE_HISTORY),
    present: cloneScene(next),
    future: state.future.slice(1),
    coalesceKey: undefined,
    lastCommitAt: 0,
  };
};
