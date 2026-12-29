import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import type { FlowEdge, FlowNode } from '../src/types/flow';
import {
  buildEdgeGeometry,
  buildOrthogonalPolyline,
  defaultOutputPortForNode,
  getGeometryPointAtProgress,
} from '../src/lib/edgeGeometry';

const node = (id: string, x: number, y: number): FlowNode => ({
  id,
  type: 'process',
  title: id,
  position: { x, y },
});

const edge = (source: FlowNode, target: FlowNode, extra: Partial<FlowEdge> = {}): FlowEdge => ({
  id: 'e1',
  sourceNodeId: source.id,
  sourcePort: 'out',
  targetNodeId: target.id,
  targetPort: 'in',
  ...extra,
});

test('default edge keeps the original bezier route and ends at the target port', () => {
  const source = node('a', 0, 0);
  const target = node('b', 400, 120);
  const geometry = buildEdgeGeometry(edge(source, target), source, target);

  assert.equal(geometry.segments.length, 1);
  assert.deepEqual(geometry.segments[0].p0, { x: 244, y: 45 });
  assert.deepEqual(geometry.segments[0].p3, { x: 386, y: 165 });
  assert.match(geometry.d, /^M 244 45 C /);
});

test('a waypoint is included in the curved path and gets its own add-bend slots', () => {
  const source = node('a', 0, 0);
  const target = node('b', 400, 120);
  const geometry = buildEdgeGeometry(
    edge(source, target, { waypoints: [{ x: 320, y: 260 }] }),
    source,
    target
  );

  assert.equal(geometry.segments.length, 2);
  assert.deepEqual(geometry.segments[0].p3, { x: 320, y: 260 });
  assert.deepEqual(geometry.segments[1].p0, { x: 320, y: 260 });
  assert.deepEqual(geometry.segments[1].p3, { x: 386, y: 165 });
  assert.equal(geometry.addHandles.length, 2);
  assert.deepEqual(
    geometry.addHandles.map((handle) => handle.index),
    [0, 1]
  );
});

test('orthogonal routing exits the source and enters the target horizontally', () => {
  const source = node('a', 0, 0);
  const target = node('b', 500, 200);
  const geometry = buildEdgeGeometry(
    edge(source, target, {
      routing: 'orthogonal',
      waypoints: [{ x: 320, y: 120 }],
    }),
    source,
    target
  );

  assert.ok(geometry.segments.length > 2);
  const first = geometry.segments[0];
  assert.equal(first.p0.y, 45);
  assert.equal(first.p3.y, 45);
  assert.ok(first.p3.x > first.p0.x);

  const last = geometry.segments[geometry.segments.length - 1];
  assert.equal(last.p2.y, last.p3.y);
  assert.equal(last.p3.x, 486);
  assert.ok(last.p2.x < last.p3.x);
  assert.ok(geometry.segments.some((segment) => segment.p3.x === 320));
  assert.equal(geometry.addHandles.length, 2);
});

test('orthogonal routing keeps a single dragged waypoint as a visible detour', () => {
  const source = node('a', 0, 0);
  const target = node('b', 400, 120);
  const geometry = buildEdgeGeometry(
    edge(source, target, {
      routing: 'orthogonal',
      waypoints: [{ x: 320, y: 260 }],
    }),
    source,
    target
  );

  const polyline = buildOrthogonalPolyline(
    geometry.source,
    [{ x: 320, y: 260 }],
    geometry.target,
    false
  );
  assert.ok(
    polyline.some((point) => Math.abs(point.x - 320) < 0.01 && Math.abs(point.y - 260) < 0.01),
    'the waypoint stays on the routed path'
  );
  assert.ok(
    polyline.some((point) => Math.abs(point.x - 368) < 0.01),
    'the return leg uses a different x so it does not retrace the outgoing leg'
  );
  // Both outgoing and returned vertical runs must remain in the rounded path.
  assert.ok(geometry.segments.length >= 5);
});

test('edge labels sit just above a straight connector so handles stay clear', () => {
  const source = node('a', 0, 0);
  const target = node('b', 400, 0);
  const geometry = buildEdgeGeometry(edge(source, target), source, target);
  assert.equal(geometry.segments[0].p0.y, 45);
  assert.ok(geometry.labelPoint.y < 45);
});

test('geometry progress returns points along the routed connector', () => {
  const source = node('a', 0, 0);
  const target = node('b', 400, 120);
  const geometry = buildEdgeGeometry(
    edge(source, target, { waypoints: [{ x: 320, y: 260 }] }),
    source,
    target
  );

  const start = getGeometryPointAtProgress(geometry, 0);
  const end = getGeometryPointAtProgress(geometry, 1);
  assert.ok(Math.abs(start.x - 244) < 0.01 && Math.abs(start.y - 45) < 0.01);
  assert.ok(Math.abs(end.x - 386) < 0.01 && Math.abs(end.y - 165) < 0.01);
});

test('default output ports follow node kinds', () => {
  assert.equal(defaultOutputPortForNode({ ...node('p', 0, 0), type: 'process' }), 'out');
  assert.equal(
    defaultOutputPortForNode({ ...node('d', 0, 0), type: 'decision' } as FlowNode),
    'out_true'
  );
  assert.equal(
    defaultOutputPortForNode({ ...node('l', 0, 0), type: 'loop' } as FlowNode),
    'loop_continue'
  );
});
