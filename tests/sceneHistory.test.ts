import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, FlowNode } from '../src/types/flow';
import {
  MAX_SCENE_HISTORY,
  canRedoSceneHistory,
  canUndoSceneHistory,
  commitSceneHistory,
  createSceneHistory,
  redoSceneHistory,
  resetSceneHistory,
  undoSceneHistory,
} from '../src/engine/sceneHistory';

const pos = { x: 0, y: 0 };

const node = (id: string, title = id): FlowNode => ({
  id,
  type: 'process',
  title,
  position: pos,
});

const scene = (nodes: FlowNode[]): Scene => ({
  id: 'test-scene',
  title: 'Test',
  subtitle: '',
  description: '',
  category: 'Custom',
  flowchartType: 'process',
  nodes,
  edges: [],
});

test('commit, undo and redo restore canvas changes in order', () => {
  let history = createSceneHistory(scene([node('a')]));
  assert.equal(canUndoSceneHistory(history), false);
  assert.equal(canRedoSceneHistory(history), false);

  history = commitSceneHistory(
    history,
    (prev) => ({ ...prev, nodes: [...prev.nodes, node('b')] }),
    { now: 1000 }
  );
  assert.deepEqual(history.present.nodes.map((n) => n.id), ['a', 'b']);
  assert.equal(canUndoSceneHistory(history), true);
  assert.equal(canRedoSceneHistory(history), false);

  history = commitSceneHistory(
    history,
    (prev) => ({ ...prev, nodes: prev.nodes.filter((n) => n.id !== 'a') }),
    { now: 2000 }
  );
  assert.deepEqual(history.present.nodes.map((n) => n.id), ['b']);

  history = undoSceneHistory(history);
  assert.deepEqual(history.present.nodes.map((n) => n.id), ['a', 'b']);
  assert.equal(canRedoSceneHistory(history), true);

  history = undoSceneHistory(history);
  assert.deepEqual(history.present.nodes.map((n) => n.id), ['a']);
  assert.equal(canUndoSceneHistory(history), false);

  history = redoSceneHistory(history);
  assert.deepEqual(history.present.nodes.map((n) => n.id), ['a', 'b']);

  history = redoSceneHistory(history);
  assert.deepEqual(history.present.nodes.map((n) => n.id), ['b']);
  assert.equal(canRedoSceneHistory(history), false);
});

test('consecutive coalesced edits become one undo step', () => {
  let history = createSceneHistory(scene([node('a')]));
  history = commitSceneHistory(
    history,
    (prev) => ({ ...prev, nodes: [{ ...prev.nodes[0], position: { x: 10, y: 0 } }] }),
    { coalesceKey: 'position:a', coalesceMs: 800, now: 1000 }
  );
  history = commitSceneHistory(
    history,
    (prev) => ({ ...prev, nodes: [{ ...prev.nodes[0], position: { x: 20, y: 0 } }] }),
    { coalesceKey: 'position:a', coalesceMs: 800, now: 1300 }
  );
  history = commitSceneHistory(
    history,
    (prev) => ({ ...prev, nodes: [{ ...prev.nodes[0], position: { x: 30, y: 0 } }] }),
    { coalesceKey: 'position:a', coalesceMs: 800, now: 1600 }
  );

  assert.equal(history.present.nodes[0].position.x, 30);
  assert.equal(history.past.length, 1);

  history = undoSceneHistory(history);
  assert.equal(history.present.nodes[0].position.x, 0);
});

test('a new edit after undo clears the redo stack', () => {
  let history = createSceneHistory(scene([node('a')]));
  history = commitSceneHistory(history, (prev) => ({ ...prev, title: 'One' }), { now: 100 });
  history = commitSceneHistory(history, (prev) => ({ ...prev, title: 'Two' }), { now: 200 });
  history = undoSceneHistory(history);
  assert.equal(history.present.title, 'One');
  assert.equal(canRedoSceneHistory(history), true);

  history = commitSceneHistory(history, (prev) => ({ ...prev, title: 'Three' }), { now: 300 });
  assert.equal(history.present.title, 'Three');
  assert.equal(canRedoSceneHistory(history), false);
});

test('history is capped at MAX_SCENE_HISTORY entries', () => {
  let history = createSceneHistory(scene([node('a')]));
  for (let i = 0; i < MAX_SCENE_HISTORY + 15; i += 1) {
    history = commitSceneHistory(history, (prev) => ({ ...prev, title: `v${i}` }), {
      now: i * 1000,
    });
  }
  assert.equal(history.past.length, MAX_SCENE_HISTORY);
});

test('resetSceneHistory starts a fresh history for a newly loaded model', () => {
  let history = createSceneHistory(scene([node('a')]));
  history = commitSceneHistory(history, (prev) => ({ ...prev, title: 'Edited' }), { now: 1 });
  history = resetSceneHistory(scene([node('loaded')]));
  assert.equal(history.present.nodes[0].id, 'loaded');
  assert.equal(canUndoSceneHistory(history), false);
  assert.equal(canRedoSceneHistory(history), false);
});
