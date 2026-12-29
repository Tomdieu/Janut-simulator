import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { validateScene } from '../src/lib/sceneValidation';

const sceneWithEdge = (edgeExtra: Record<string, unknown>) => ({
  id: 'edge-validation',
  title: 'Edge validation',
  subtitle: 'Checks connector fields',
  description: 'Minimal scene for validating edge routing data.',
  category: 'Custom',
  flowchartType: 'process',
  nodes: [
    { id: 'a', type: 'process', title: 'A', position: { x: 0, y: 0 } },
    { id: 'b', type: 'process', title: 'B', position: { x: 300, y: 0 } },
  ],
  edges: [
    {
      id: 'e1',
      sourceNodeId: 'a',
      sourcePort: 'out',
      targetNodeId: 'b',
      targetPort: 'in',
      ...edgeExtra,
    },
  ],
});

test('validateScene accepts connector waypoints and routing styles', () => {
  const result = validateScene(
    sceneWithEdge({
      routing: 'orthogonal',
      waypoints: [{ x: 180, y: 120 }],
    })
  );
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.deepEqual(result.scene?.edges[0].waypoints, [{ x: 180, y: 120 }]);
  assert.equal(result.scene?.edges[0].routing, 'orthogonal');
});

test('validateScene rejects malformed connector waypoints and routing', () => {
  const result = validateScene(
    sceneWithEdge({
      routing: 'diagonal',
      waypoints: [{ x: 120, y: 'bad' }],
    })
  );
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes('routing must be')));
  assert.ok(result.errors.some((error) => error.includes('waypoints[0]')));
});
