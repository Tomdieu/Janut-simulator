import test from 'node:test';
import assert from 'node:assert/strict';
import type { Scene } from '../src/types/flow';
import {
  buildPdfFromJpeg,
  buildSceneHtml,
  buildSceneSvg,
  exportFileName,
} from '../src/lib/canvasExport';

function makeScene(): Scene {
  return {
    id: 'export-1',
    title: 'Order Flow',
    subtitle: 'Example flow',
    description: 'A small example for export.',
    category: 'Commerce',
    flowchartType: 'process',
    nodes: [
      {
        id: 'start',
        type: 'start_end',
        subType: 'start',
        title: 'Start <Order>',
        description: 'Customer places an order & pays',
        position: { x: 60, y: 80 },
      },
      {
        id: 'check',
        type: 'decision',
        ruleType: 'binary_branch',
        conditionExpression: 'orderAmount >= 100',
        title: 'Check amount',
        position: { x: 380, y: 80 },
      } as any,
    ],
    edges: [
      {
        id: 'e1',
        sourceNodeId: 'start',
        sourcePort: 'out',
        targetNodeId: 'check',
        targetPort: 'in',
        label: 'token',
      },
    ],
  };
}

test('buildSceneSvg renders all nodes, edges, labels and escapes text', () => {
  const built = buildSceneSvg(makeScene());
  assert.ok(built.width > 400);
  assert.ok(built.height > 200);
  assert.match(built.svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.ok(built.svg.includes('Start &lt;Order&gt;'));
  assert.ok(built.svg.includes('Customer places an order &amp; pays'));
  assert.ok(built.svg.includes('orderAmount &gt;= 100'));
  assert.ok(built.svg.includes('>token<'));
  assert.ok(built.svg.includes('marker-end="url(#export-arrow)"'));
  assert.ok(built.svg.includes('START'));
  assert.ok(built.svg.includes('DECISION'));
});

test('buildSceneHtml embeds the svg and escapes the title', () => {
  const scene = makeScene();
  scene.title = 'Flow <1>';
  const { svg } = buildSceneSvg(scene);
  const html = buildSceneHtml(scene, svg);
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('<title>Flow &lt;1&gt;</title>'));
  assert.ok(html.includes(svg));
});

test('exportFileName makes a safe file name', () => {
  const scene = makeScene();
  assert.equal(exportFileName(scene, 'png'), 'order-flow.png');
  scene.title = '  My Flow / #2  ';
  assert.equal(exportFileName(scene, 'pdf'), 'my-flow-2.pdf');
  scene.title = '   ';
  assert.equal(exportFileName(scene, 'svg'), 'flow-simulation.svg');
});

test('buildPdfFromJpeg builds a valid single-page PDF', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const pdf = buildPdfFromJpeg(jpeg, 1200, 800);
  const text = Buffer.from(pdf).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.includes('/MediaBox [0 0 900 600]'));
  assert.ok(text.includes('/Width 1200 /Height 800'));
  assert.ok(text.includes('/Filter /DCTDecode /Length 4'));
  assert.ok(text.includes('startxref'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));

  // The xref offset must point at the "xref" table.
  const match = text.match(/startxref\n(\d+)\n%%EOF/);
  assert.ok(match);
  const offset = Number(match[1]);
  assert.equal(text.slice(offset, offset + 4), 'xref');
});
