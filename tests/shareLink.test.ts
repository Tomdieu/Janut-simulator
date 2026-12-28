import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMPRESSED_SCENE_PARAM,
  decodeSceneFromCompressedParam,
  decodeSceneFromUrl,
  encodeSceneToCompressedParam,
  encodeSceneToUrl,
  loadSharedSceneFromUrl,
  parseSharedSceneFromLocation,
} from '../src/utils/shareUtils';
import { TEMPLATES } from '../src/data/defaultTemplates';

const scene = TEMPLATES[0];

test('a compressed link keeps every node and edge', async () => {
  const encoded = await encodeSceneToCompressedParam(scene);
  assert.ok(encoded, 'compression should be available in Node and browsers');
  assert.equal(encoded.includes('+'), false);
  assert.equal(encoded.includes('/'), false);
  assert.equal(encoded.includes('='), false);

  const decoded = await decodeSceneFromCompressedParam(encoded);
  assert.deepEqual(decoded, scene);
});

test('a compressed link is much shorter than the base64 link', async () => {
  const compressed = await encodeSceneToCompressedParam(scene);
  const plain = encodeSceneToUrl(scene);
  assert.ok(compressed);
  assert.ok(compressed.length < plain.length * 0.6, `compressed=${compressed.length} plain=${plain.length}`);
});

test('the old base64 link still reads without change', () => {
  const decoded = decodeSceneFromUrl(encodeSceneToUrl(scene));
  assert.deepEqual(decoded, scene);
});

test('a broken compressed value returns null and does not throw', async () => {
  assert.equal(await decodeSceneFromCompressedParam('not-a-real-payload'), null);
});

test('the compressed link uses its own query key', () => {
  assert.equal(COMPRESSED_SCENE_PARAM, 'flowz');
});

test('the boot loader reads a compressed link and its step', async () => {
  const encoded = await encodeSceneToCompressedParam(scene);
  assert.ok(encoded);
  (globalThis as any).window = {
    location: { search: `?${COMPRESSED_SCENE_PARAM}=${encoded}&step=2`, hash: '' },
  };
  await loadSharedSceneFromUrl();
  const parsed = parseSharedSceneFromLocation();
  delete (globalThis as any).window;
  assert.deepEqual(parsed?.scene, scene);
  assert.equal(parsed?.stepIndex, 2);
});
