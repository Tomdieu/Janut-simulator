import test from 'node:test';
import assert from 'node:assert/strict';
import type { FlowEdge, FlowNode } from '../src/types/flow';
import {
  HORIZONTAL_TREE_LAYOUT_DEFAULTS,
  computeHorizontalTreeLayout,
} from '../src/lib/treeLayout';

const node = (id: string, x = 0, y = 0): FlowNode => ({
  id,
  type: 'process',
  title: id,
  position: { x, y },
});

const edge = (source: string, target: string, extra: Partial<FlowEdge> = {}): FlowEdge => ({
  id: `${source}-${target}`,
  sourceNodeId: source,
  sourcePort: 'out',
  targetNodeId: target,
  targetPort: 'in',
  ...extra,
});

test('horizontal tree layout places a chain from left to right', () => {
  const nodes = [node('end', 5, 5), node('b', 5, 5), node('start', 5, 5), node('a', 5, 5)];
  const edges = [edge('start', 'a'), edge('a', 'b'), edge('b', 'end')];
  const { positions, layers } = computeHorizontalTreeLayout(nodes, edges);

  assert.deepEqual(layers, [['start'], ['a'], ['b'], ['end']]);
  assert.ok(positions.start.x < positions.a.x);
  assert.ok(positions.a.x < positions.b.x);
  assert.ok(positions.b.x < positions.end.x);
  assert.equal(positions.start.y, positions.a.y);
  assert.equal(positions.a.y, positions.end.y);
  assert.equal(positions.start.x - HORIZONTAL_TREE_LAYOUT_DEFAULTS.originX, 0);
});

test('horizontal tree layout stacks branches with room between rows', () => {
  const nodes = [
    node('start'),
    node('decision'),
    node('branchA'),
    node('branchB'),
    node('end'),
  ];
  const edges = [
    edge('start', 'decision'),
    edge('decision', 'branchA'),
    edge('decision', 'branchB'),
    edge('branchA', 'end'),
    edge('branchB', 'end'),
  ];
  const { positions, layers } = computeHorizontalTreeLayout(nodes, edges);

  assert.deepEqual(layers, [['start'], ['decision'], ['branchA', 'branchB'], ['end']]);
  assert.equal(positions.branchA.x, positions.branchB.x);
  const rowGap = Math.abs(positions.branchA.y - positions.branchB.y);
  const minimumRowGap =
    HORIZONTAL_TREE_LAYOUT_DEFAULTS.nodeHeight +
    HORIZONTAL_TREE_LAYOUT_DEFAULTS.verticalGap;
  assert.ok(rowGap >= minimumRowGap);
  assert.ok(positions.start.x < positions.decision.x);
  assert.ok(positions.decision.x < positions.branchA.x);
  assert.ok(positions.branchA.x < positions.end.x);
});

test('sinks align on the rightmost column even with uneven branch lengths', () => {
  const nodes = [node('start'), node('short'), node('long1'), node('long2'), node('end')];
  const edges = [
    edge('start', 'short'),
    edge('start', 'long1'),
    edge('long1', 'long2'),
    edge('short', 'end'),
    edge('long2', 'end'),
  ];
  const { positions, layers } = computeHorizontalTreeLayout(nodes, edges);

  assert.equal(layers[0][0], 'start');
  const rightmostX = Math.max(...Object.values(positions).map((point) => point.x));
  assert.equal(positions.end.x, rightmostX);
  assert.ok(positions.start.x < positions.short.x);
  assert.ok(positions.long1.x < positions.long2.x);
  assert.ok(positions.long2.x < positions.end.x);
});

test('loop-back and cyclic edges do not break the tree layout', () => {
  const nodes = [node('start'), node('work'), node('end'), node('loopA'), node('loopB')];
  const edges = [
    edge('start', 'work'),
    edge('work', 'end'),
    edge('end', 'work', { isLoopBack: true }),
    edge('loopA', 'loopB'),
    edge('loopB', 'loopA'),
  ];
  const { positions } = computeHorizontalTreeLayout(nodes, edges);

  assert.deepEqual(Object.keys(positions).sort(), ['end', 'loopA', 'loopB', 'start', 'work'].sort());
  assert.ok(positions.start.x < positions.work.x);
  assert.ok(positions.work.x < positions.end.x);
  assert.equal(positions.end.x, Math.max(...Object.values(positions).map((point) => point.x)));
  assert.notDeepEqual(positions.loopA, positions.loopB);
});

test('layout options adjust spacing without overlapping nodes', () => {
  const nodes = [node('a'), node('b'), node('c')];
  const edges = [edge('a', 'b'), edge('a', 'c')];
  const { positions } = computeHorizontalTreeLayout(nodes, edges, {
    originX: 10,
    originY: 20,
    nodeWidth: 200,
    nodeHeight: 100,
    horizontalGap: 120,
    verticalGap: 80,
  });
  assert.equal(positions.a.x, 10);
  assert.equal(positions.b.x, 330);
  assert.ok(Math.abs(positions.b.y - positions.c.y) >= 180);
});
