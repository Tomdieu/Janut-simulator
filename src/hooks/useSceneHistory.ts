import { useCallback, useState } from 'react';
import { Scene } from '../types/flow';
import {
  SceneHistoryCommitOptions,
  SceneHistoryState,
  commitSceneHistory,
  createSceneHistory,
  redoSceneHistory,
  resetSceneHistory,
  undoSceneHistory,
} from '../engine/sceneHistory';

export const useSceneHistory = (initialScene: Scene | (() => Scene)) => {
  const [history, setHistory] = useState<SceneHistoryState>(() =>
    createSceneHistory(typeof initialScene === 'function' ? initialScene() : initialScene)
  );

  const commitScene = useCallback(
    (updater: Scene | ((prev: Scene) => Scene), options?: SceneHistoryCommitOptions) => {
      setHistory((prev) => commitSceneHistory(prev, updater, options));
    },
    []
  );

  const replaceScene = useCallback((nextScene: Scene) => {
    setHistory(() => resetSceneHistory(nextScene));
  }, []);

  const undo = useCallback(() => {
    setHistory((prev) => undoSceneHistory(prev));
  }, []);

  const redo = useCallback(() => {
    setHistory((prev) => redoSceneHistory(prev));
  }, []);

  return {
    scene: history.present,
    commitScene,
    replaceScene,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
};
