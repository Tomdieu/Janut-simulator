import type { FlowNode, Scene, Swimlane } from '../types/flow';
import { buildEdgeGeometry, getNodePortCoords } from './edgeGeometry';

export type ExportFormat = 'png' | 'pdf' | 'svg' | 'html';

export interface BuiltSvg {
  svg: string;
  width: number;
  height: number;
}

const NODE_WIDTH = 230;
const NODE_MIN_HEIGHT = 112;
const HEADER_HEIGHT = 36;
const PADDING = 12;
const LINE_HEIGHT = 14;
const PADDING_AROUND = 60;
const SCALE = 2;
const MAX_PIXELS = 8000;

const COLORS = {
  canvas: '#f8f8f9',
  panel: '#ffffff',
  subtle: '#fafafa',
  inset: '#f4f4f5',
  line: '#e7e7e8',
  lineStrong: '#d0d0d3',
  ink: '#18181b',
  muted: '#66666e',
  faint: '#8b8b93',
  edge: '#71717a',
  warn: '#9a5b00',
  danger: '#c8251a',
};

const NODE_TONES: Record<string, string> = {
  start_end: '#16a34a',
  process: '#0b6cf0',
  action: '#0b6cf0',
  decision: '#9a5b00',
  condition: '#9a5b00',
  input_output: '#4338ca',
  data_store: '#0e7490',
  entity: '#0e7490',
  http_request: '#0369a1',
  fork_join: '#0f766e',
  loop: '#7c3aed',
  actor: '#66666e',
};

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncate(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 1))}…`;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  words.forEach((word) => {
    if (!current) {
      current = word;
    } else if (`${current} ${word}`.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  });
  if (current) lines.push(current);
  if (lines.length === 0) return [];
  // Put a long single word on the line and truncate only if it is huge.
  return lines.map((line) => truncate(line, maxChars + 4));
}

interface NodeLayout {
  height: number;
  badgeText: string;
  tone: string;
  descriptionLines: string[];
  extraLines: string[];
  isStart: boolean;
  isEnd: boolean;
  dualOutputs: boolean;
}

function getNodeLayout(node: FlowNode): NodeLayout {
  const raw = node as any;
  let badgeText = 'Actor';
  let tone = NODE_TONES.actor;
  let extraLines: string[] = [];

  switch (node.type) {
    case 'start_end': {
      const isStart = raw.subType === 'start' || node.title.toLowerCase().includes('start');
      badgeText = isStart ? 'Start' : 'End';
      tone = isStart ? NODE_TONES.start_end : COLORS.danger;
      if (raw.stateConstraint) {
        extraLines = wrapText(`When ${raw.stateConstraint}`, 36);
      }
      break;
    }
    case 'process':
    case 'action': {
      badgeText = 'Process';
      tone = NODE_TONES.process;
      const ops = raw.assignments as Array<{ target: string; expression: string }> | undefined;
      if (ops && ops.length > 0) {
        ops.slice(0, 2).forEach((op) => {
          extraLines.push(truncate(`${op.target || '?'} = ${op.expression || '?'}`, 36));
        });
        if (ops.length > 2) extraLines.push(`+${ops.length - 2} more operations`);
      } else if (raw.valueAmount !== undefined) {
        const prefix = raw.currency || '';
        const suffix = node.unit && node.unit !== prefix ? ` ${node.unit}` : '';
        extraLines.push(`Value  ${prefix}${raw.valueAmount}${suffix}`);
      }
      break;
    }
    case 'decision':
    case 'condition': {
      badgeText = 'Decision';
      tone = NODE_TONES.decision;
      if (raw.ruleType === 'percentage_split') {
        extraLines.push(
          truncate(`A · ${raw.branchALabel || 'Branch A'}`, 26) +
            `  ${raw.splitPercentageA ?? 50}%`
        );
        extraLines.push(
          truncate(`B · ${raw.branchBLabel || 'Branch B'}`, 26) +
            `  ${raw.splitPercentageB ?? 50}%`
        );
      } else {
        const expr =
          raw.conditionExpression ||
          `${raw.thresholdVariable || 'token.amount'} ${raw.thresholdOperator || '>='} ${
            raw.thresholdValue ?? 0
          }`;
        extraLines = wrapText(String(expr), 36);
      }
      break;
    }
    case 'input_output': {
      badgeText = raw.ioType === 'input' ? 'Input' : 'Output';
      tone = NODE_TONES.input_output;
      if (raw.payloadSchema) extraLines = wrapText(String(raw.payloadSchema), 36).slice(0, 3);
      break;
    }
    case 'data_store':
    case 'entity': {
      badgeText = 'Data store';
      tone = NODE_TONES.data_store;
      const state = (raw.state || {}) as Record<string, any>;
      const skip = new Set(['currency', 'unit', 'metadata', 'goal']);
      const entries = Object.entries(state).filter(
        ([key, value]) =>
          !skip.has(key) &&
          (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean')
      );
      entries.slice(0, 4).forEach(([key, value]) => {
        extraLines.push(truncate(`${key}: ${String(value)}`, 36));
      });
      if (entries.length > 4) extraLines.push(`+${entries.length - 4} more`);
      break;
    }
    case 'http_request': {
      const request = raw.request || {};
      badgeText = `HTTP ${request.method || 'GET'}`;
      tone = NODE_TONES.http_request;
      extraLines.push(truncate(String(request.url || 'No URL set'), 36));
      extraLines.push(
        `${(request.timeoutMs || 10000) / 1000}s timeout · ${request.mock?.enabled ? 'Mock' : 'Live'}`
      );
      break;
    }
    case 'fork_join': {
      badgeText = raw.subType === 'fork' ? 'Fork' : 'Join';
      tone = NODE_TONES.fork_join;
      break;
    }
    case 'loop': {
      badgeText = 'Loop';
      tone = NODE_TONES.loop;
      extraLines.push(
        `Max iterations  ${raw.maxIterationsExpression || raw.maxIterations || '?'}`
      );
      if (raw.loopCondition) extraLines.push(truncate(String(raw.loopCondition), 36));
      break;
    }
    default: {
      badgeText = 'Actor';
      tone = NODE_TONES.actor;
      if (raw.role) extraLines.push(truncate(String(raw.role), 36));
    }
  }

  const descriptionLines = node.description ? wrapText(node.description, 36).slice(0, 4) : [];
  const bodyHeight =
    PADDING + 16 + descriptionLines.length * LINE_HEIGHT + extraLines.length * LINE_HEIGHT + PADDING;
  const height = Math.max(NODE_MIN_HEIGHT, HEADER_HEIGHT + bodyHeight);

  const isStart = node.type === 'start_end' && (raw.subType === 'start' || badgeText === 'Start');
  const isEnd = node.type === 'start_end' && !isStart;
  const dualOutputs =
    node.type === 'decision' ||
    node.type === 'condition' ||
    node.type === 'loop' ||
    (node.type === 'fork_join' && raw.subType !== 'join');

  return {
    height,
    badgeText,
    tone,
    descriptionLines,
    extraLines,
    isStart,
    isEnd,
    dualOutputs,
  };
}

interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function renderLane(lane: Swimlane, bounds: Bounds): string {
  const x = bounds.minX - 30;
  const width = bounds.maxX - bounds.minX + 60;
  return [
    `<rect x="${x}" y="${lane.y}" width="${width}" height="${lane.height}" fill="${COLORS.subtle}" stroke="${COLORS.line}" />`,
    `<rect x="${x + 12}" y="${lane.y + 8}" width="${Math.max(
      120,
      (lane.name.length + lane.role.length + 3) * 7
    )}" height="22" rx="5" fill="${COLORS.panel}" stroke="${COLORS.line}" />`,
    `<circle cx="${x + 24}" cy="${lane.y + 19}" r="3" fill="${escapeXml(lane.color || '#0b6cf0')}" />`,
    `<text x="${x + 32}" y="${lane.y + 23}" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="500" fill="${COLORS.ink}">${escapeXml(
      lane.name
    )}</text>`,
    `<text x="${x + 38 + lane.name.length * 6.4}" y="${lane.y + 23}" font-family="Inter, system-ui, sans-serif" font-size="10" fill="${COLORS.muted}">${escapeXml(
      lane.role
    )}</text>`,
  ].join('\n');
}

function renderEdge(edge: Scene['edges'][number], scene: Scene): string | null {
  const source = scene.nodes.find((n) => n.id === edge.sourceNodeId);
  const target = scene.nodes.find((n) => n.id === edge.targetNodeId);
  if (!source || !target) return null;
  const geometry = buildEdgeGeometry(edge, source, target);
  const stroke = edge.isLoopBack ? COLORS.warn : COLORS.edge;
  const parts = [
    `<path d="${geometry.d}" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" marker-end="url(#export-arrow)" />`,
  ];
  if (edge.label) {
    const label = String(edge.label);
    const width = Math.max(26, label.length * 6 + 12);
    const lx = geometry.labelPoint.x - width / 2;
    const ly = geometry.labelPoint.y - 9;
    parts.push(
      `<rect x="${lx}" y="${ly}" width="${width}" height="18" rx="4" fill="${COLORS.panel}" stroke="${COLORS.line}" />`,
      `<text x="${geometry.labelPoint.x}" y="${geometry.labelPoint.y + 3.5}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" fill="${COLORS.ink}">${escapeXml(
        label
      )}</text>`
    );
  }
  return parts.join('\n');
}

function renderNode(node: FlowNode): string {
  const layout = getNodeLayout(node);
  const x = node.position.x;
  const y = node.position.y;
  const w = NODE_WIDTH;
  const h = layout.height;
  const r = 8;
  const parts: string[] = [];

  // Card body
  parts.push(
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${COLORS.panel}" stroke="${COLORS.line}" stroke-width="1" />`
  );
  // Header with rounded top corners
  parts.push(
    `<path d="M ${x + r} ${y} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} V ${
      y + HEADER_HEIGHT
    } H ${x} V ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} Z" fill="${COLORS.subtle}" />`,
    `<line x1="${x}" y1="${y + HEADER_HEIGHT}" x2="${x + w}" y2="${y + HEADER_HEIGHT}" stroke="${
      COLORS.line
    }" stroke-width="1" />`
  );
  // Title
  parts.push(
    `<text x="${x + 12}" y="${y + 23}" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="600" fill="${
      COLORS.ink
    }">${escapeXml(truncate(node.title || 'Untitled', 28))}</text>`
  );

  // Badge
  const bodyTop = y + HEADER_HEIGHT + PADDING;
  parts.push(
    `<text x="${x + 12}" y="${bodyTop + 11}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9.5" font-weight="600" letter-spacing="0.6" fill="${
      layout.tone
    }">${escapeXml(layout.badgeText.toUpperCase())}</text>`
  );

  let baseline = bodyTop + 16;
  layout.descriptionLines.forEach((line) => {
    baseline += LINE_HEIGHT;
    parts.push(
      `<text x="${x + 12}" y="${baseline}" font-family="Inter, system-ui, sans-serif" font-size="11" fill="${
        COLORS.muted
      }">${escapeXml(line)}</text>`
    );
  });
  layout.extraLines.forEach((line) => {
    baseline += LINE_HEIGHT;
    parts.push(
      `<text x="${x + 12}" y="${baseline}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" fill="#3f3f46">${escapeXml(
        line
      )}</text>`
    );
  });

  // Ports
  const port = (px: number, py: number, color: string) => {
    parts.push(
      `<circle cx="${px}" cy="${py}" r="5" fill="${COLORS.panel}" stroke="${color}" stroke-width="1.8" />`
    );
  };
  if (!layout.isStart) {
    const p = getNodePortCoords(node, 'in');
    port(p.x, p.y, COLORS.lineStrong);
  }
  if (!layout.isEnd) {
    if (layout.dualOutputs) {
      const a = getNodePortCoords(node, node.type === 'loop' ? 'loop_continue' : 'out_a');
      const b = getNodePortCoords(node, node.type === 'loop' ? 'loop_exit' : 'out_b');
      port(a.x, a.y, COLORS.warn);
      port(b.x, b.y, COLORS.warn);
    } else {
      const p = getNodePortCoords(node, 'out');
      port(p.x, p.y, COLORS.lineStrong);
    }
  }

  return parts.join('\n');
}

/**
 * Build a standalone SVG of the whole scene (all nodes and edges, not only the
 * visible viewport) using the canvas model data.
 */
export function buildSceneSvg(scene: Scene): BuiltSvg {
  const layouts = new Map<string, NodeLayout>();
  scene.nodes.forEach((node) => layouts.set(node.id, getNodeLayout(node)));

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  scene.nodes.forEach((node) => {
    const layout = layouts.get(node.id)!;
    minX = Math.min(minX, node.position.x);
    minY = Math.min(minY, node.position.y);
    maxX = Math.max(maxX, node.position.x + NODE_WIDTH);
    maxY = Math.max(maxY, node.position.y + layout.height);
  });

  scene.edges.forEach((edge) => {
    const source = scene.nodes.find((n) => n.id === edge.sourceNodeId);
    const target = scene.nodes.find((n) => n.id === edge.targetNodeId);
    if (!source || !target) return;
    const geometry = buildEdgeGeometry(edge, source, target);
    geometry.samples.forEach((point) => {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    });
    (edge.waypoints || []).forEach((point) => {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    });
  });

  (scene.swimlanes || []).forEach((lane) => {
    minX = Math.min(minX, -20);
    maxX = Math.max(maxX, NODE_WIDTH + 20);
    minY = Math.min(minY, lane.y);
    maxY = Math.max(maxY, lane.y + lane.height);
  });

  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 400;
    maxY = 300;
  }

  const bounds: Bounds = { minX, minY, maxX, maxY };
  const viewX = minX - PADDING_AROUND;
  const viewY = minY - PADDING_AROUND;
  const width = Math.max(200, maxX - minX + PADDING_AROUND * 2);
  const height = Math.max(160, maxY - minY + PADDING_AROUND * 2);

  const lanes = (scene.swimlanes || []).map((lane) => renderLane(lane, bounds)).join('\n');
  const edges = scene.edges
    .map((edge) => renderEdge(edge, scene))
    .filter((item): item is string => Boolean(item))
    .join('\n');
  const nodes = scene.nodes.map((node) => renderNode(node)).join('\n');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(
    width
  )}" height="${Math.round(height)}" viewBox="${viewX} ${viewY} ${width} ${height}">
<defs>
<marker id="export-arrow" viewBox="0 0 16 16" refX="15" refY="8" markerWidth="17" markerHeight="17" markerUnits="userSpaceOnUse" orient="auto">
<path d="M 0 1.2 L 15 8 L 0 14.8 L 3.2 8 Z" fill="${COLORS.edge}" />
</marker>
</defs>
<rect x="${viewX}" y="${viewY}" width="${width}" height="${height}" fill="${COLORS.canvas}" />
${lanes}
${edges}
${nodes}
</svg>`;

  return { svg, width: Math.round(width), height: Math.round(height) };
}

/** Build a standalone HTML page that shows the exported diagram. */
export function buildSceneHtml(scene: Scene, svg: string): string {
  const title = escapeXml(scene.title || 'Flow simulation');
  const subtitle = scene.subtitle ? `<p class="subtitle">${escapeXml(scene.subtitle)}</p>` : '';
  const description = scene.description
    ? `<p class="description">${escapeXml(scene.description)}</p>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 32px; background: #ffffff; color: #18181b; font-family: Inter, system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 1400px; margin: 0 auto; }
  h1 { font-size: 22px; margin: 0 0 6px; letter-spacing: -0.01em; }
  .subtitle, .description { margin: 0 0 6px; color: #66666e; font-size: 14px; }
  .diagram { margin-top: 24px; border: 1px solid #e7e7e8; border-radius: 10px; overflow: auto; background: #f8f8f9; padding: 12px; }
  .diagram svg { display: block; max-width: none; height: auto; }
  footer { margin-top: 20px; color: #8b8b93; font-size: 12px; }
</style>
</head>
<body>
<main>
<h1>${title}</h1>
${subtitle}
${description}
<div class="diagram">
${svg}
</div>
<footer>Created with Janut Simulator</footer>
</main>
</body>
</html>`;
}

/** Build a minimal single-page PDF that embeds one JPEG image. */
export function buildPdfFromJpeg(
  jpeg: Uint8Array,
  imageWidth: number,
  imageHeight: number
): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let length = 0;
  const push = (data: string | Uint8Array) => {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };

  const offsets: number[] = [];
  const writeObject = (num: number, parts: Array<string | Uint8Array>) => {
    offsets[num] = length;
    push(`${num} 0 obj\n`);
    parts.forEach((part) => push(part));
    push('\nendobj\n');
  };

  // Page size in points (96 dpi pixels to 72 dpi points).
  const pageWidth = Number((imageWidth * 0.75).toFixed(2));
  const pageHeight = Number((imageHeight * 0.75).toFixed(2));

  push('%PDF-1.4\n');
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  writeObject(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
  writeObject(2, ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
  writeObject(3, [
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
  ]);
  writeObject(4, [
    `<< /Type /XObject /Subtype /Image /Width ${imageWidth} /Height ${imageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    jpeg,
    '\nendstream',
  ]);
  const content = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im0 Do Q`;
  writeObject(5, [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`]);

  const xrefOffset = length;
  push('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i += 1) {
    push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const result = new Uint8Array(length);
  let cursor = 0;
  chunks.forEach((chunk) => {
    result.set(chunk, cursor);
    cursor += chunk.length;
  });
  return result;
}

export function exportFileName(scene: Scene, format: ExportFormat): string {
  const base = (scene.title || 'flow-simulation')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${base || 'flow-simulation'}.${format}`;
}

function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function rasterizeSvg(
  built: BuiltSvg
): Promise<{ canvas: HTMLCanvasElement; scale: number }> {
  const largest = Math.max(built.width, built.height);
  const scale = Math.min(SCALE, Math.max(1, MAX_PIXELS / largest));
  const blob = new Blob([built.svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Could not render the diagram image.'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(built.width * scale);
    canvas.height = Math.round(built.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available.');
    ctx.fillStyle = COLORS.canvas;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { canvas, scale };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/** Export the scene to a file and start the download. Needs a browser DOM. */
export async function exportScene(scene: Scene, format: ExportFormat): Promise<void> {
  const built = buildSceneSvg(scene);
  const fileName = exportFileName(scene, format);

  if (format === 'svg') {
    triggerDownload(new Blob([built.svg], { type: 'image/svg+xml;charset=utf-8' }), fileName);
    return;
  }

  if (format === 'html') {
    const html = buildSceneHtml(scene, built.svg);
    triggerDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), fileName);
    return;
  }

  const { canvas } = await rasterizeSvg(built);

  if (format === 'png') {
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), 'image/png');
    });
    if (!blob) throw new Error('Could not create the PNG file.');
    triggerDownload(blob, fileName);
    return;
  }

  const jpegBytes = dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92));
  const pdf = buildPdfFromJpeg(jpegBytes, canvas.width, canvas.height);
  const pdfBuffer = new ArrayBuffer(pdf.byteLength);
  new Uint8Array(pdfBuffer).set(pdf);
  triggerDownload(new Blob([pdfBuffer], { type: 'application/pdf' }), fileName);
}
