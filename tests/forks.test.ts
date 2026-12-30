import test from 'node:test';
import assert from 'node:assert/strict';
import type { Scene } from '../src/types/flow';
import { createForkedScene, findExistingFork, forkTitle } from '../src/lib/forks';

function makeScene(overrides: Partial<Scene> = {}): Scene {
  return {
    id: 'example-1',
    title: 'Order Flow',
    subtitle: '',
    description: '',
    category: 'Commerce',
    flowchartType: 'process',
    ownerId: 'user-ivan',
    ownerName: 'Ivan',
    isPublicTemplate: true,
    nodes: [],
    edges: [],
    ...overrides,
  };
}

test('fork title never repeats "(My Fork)"', () => {
  assert.equal(forkTitle(makeScene()), 'Order Flow (My Fork)');
  assert.equal(forkTitle(makeScene({ title: 'Order Flow (My Fork)' })), 'Order Flow (My Fork)');
});

test('createForkedScene makes a private copy and records the source id', () => {
  const source = makeScene();
  const fork = createForkedScene(source, { id: 'user-2', name: 'Ada' }, 'custom-1');
  assert.equal(fork.id, 'custom-1');
  assert.equal(fork.title, 'Order Flow (My Fork)');
  assert.equal(fork.ownerId, 'user-2');
  assert.equal(fork.ownerName, 'Ada');
  assert.equal(fork.category, 'Custom');
  assert.equal(fork.isPublicTemplate, false);
  assert.equal(fork.isPublicShare, false);
  assert.equal(fork.shareSlug, undefined);
  assert.equal(fork.forkedFromId, 'example-1');
  assert.equal(source.ownerId, 'user-ivan');
});

test('findExistingFork finds a fork by source id', () => {
  const source = makeScene();
  const fork = createForkedScene(source, { id: 'user-2', name: 'Ada' }, 'custom-1');
  assert.equal(findExistingFork([fork], 'user-2', source)?.id, 'custom-1');
  assert.equal(findExistingFork([fork], 'user-3', source), null);
});

test('findExistingFork matches older forks by title', () => {
  const source = makeScene();
  const oldFork = makeScene({
    id: 'custom-old',
    title: 'Order Flow (My Fork)',
    ownerId: 'user-2',
    category: 'Custom',
    isPublicTemplate: false,
  });
  assert.equal(findExistingFork([oldFork], 'user-2', source)?.id, 'custom-old');
  assert.equal(findExistingFork([oldFork], 'user-2', makeScene({ id: 'other', title: 'Stock Flow' })), null);
});
