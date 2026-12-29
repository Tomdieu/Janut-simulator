import assert from 'node:assert/strict';
import test from 'node:test';
import { createSimulationId } from '../src/lib/simulationId';

test('simulation ids remain unique for rapid creates', () => {
  const ids = Array.from({ length: 100 }, () => createSimulationId('sim', 'user-123456789'));

  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => id.startsWith('sim-user-123-')));
});

test('simulation ids support ownerless imports', () => {
  assert.match(createSimulationId('sim-import'), /^sim-import-[0-9a-f-]{36}$/i);
});
