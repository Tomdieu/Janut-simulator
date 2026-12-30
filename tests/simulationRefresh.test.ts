import assert from 'node:assert/strict';
import test from 'node:test';
import type { Scene } from '../src/types/flow';
import { useSimulationsStore } from '../src/store/useSimulationsStore';

function makeScene(id: string, title: string, updatedAt: string): Scene {
  return {
    id,
    title,
    subtitle: '',
    description: '',
    category: 'Custom',
    flowchartType: 'process',
    ownerId: 'refresh-user',
    nodes: [],
    edges: [],
    updatedAt,
  };
}

test('remote simulation refreshes add and update scenes in the signed-in library', () => {
  const store = useSimulationsStore.getState();
  store.syncForUser('refresh-user');
  store.syncRemoteScenes('refresh-user', []);

  const createdByMcp = makeScene('sim-mcp-flow', 'AI-created flow', '2026-12-30T12:00:00.000Z');
  store.syncRemoteScenes('refresh-user', [createdByMcp]);
  assert.deepEqual(useSimulationsStore.getState().simulations, [createdByMcp]);

  const completedByMcp = {
    ...createdByMcp,
    title: 'Completed AI flow',
    updatedAt: '2026-12-30T12:00:10.000Z',
  };
  store.syncRemoteScenes('refresh-user', [completedByMcp]);
  assert.deepEqual(useSimulationsStore.getState().simulations, [completedByMcp]);

  store.syncForUser(null);
});

test('remote refreshes for a previous user are ignored', () => {
  const store = useSimulationsStore.getState();
  store.syncForUser('current-user');
  store.syncRemoteScenes('previous-user', [
    makeScene('sim-previous-user', 'Previous user flow', '2026-12-30T12:00:00.000Z'),
  ]);

  assert.ok(
    useSimulationsStore.getState().simulations.every((scene) => scene.ownerId !== 'previous-user')
  );
  store.syncForUser(null);
});
