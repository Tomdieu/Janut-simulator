import type { FlowchartType, Scene } from '../types/flow';

export interface SimulationRow {
  id: string;
  ownerId: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  category: string | null;
  flowchartType: string;
  data: unknown;
  isPublic: boolean;
  shareSlug: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function rowToScene(row: SimulationRow): Scene {
  const data = (row.data && typeof row.data === 'object' ? row.data : {}) as Partial<Scene>;
  return {
    ...(data as Scene),
    id: row.id,
    title: row.title || data.title || 'Untitled Flowchart',
    subtitle: row.subtitle ?? data.subtitle ?? '',
    description: row.description ?? data.description ?? '',
    category: row.category ?? data.category ?? 'Custom',
    flowchartType: (row.flowchartType as FlowchartType) || data.flowchartType || 'process',
    ownerId: row.ownerId,
    ownerName: data.ownerName,
    isPublicTemplate: false,
    isPublicShare: Boolean(row.isPublic),
    shareSlug: row.shareSlug || undefined,
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : data.updatedAt,
    nodes: Array.isArray(data.nodes) ? data.nodes : [],
    edges: Array.isArray(data.edges) ? data.edges : [],
  };
}

export function sceneToSaveData(scene: Scene, ownerId: string) {
  const savedScene: Scene = { ...scene, ownerId, isPublicTemplate: false };
  return {
    title: scene.title?.trim() || 'Untitled Flowchart',
    subtitle: scene.subtitle ?? null,
    description: scene.description ?? null,
    category: scene.category ?? null,
    flowchartType: scene.flowchartType || 'process',
    data: savedScene as unknown as object,
  };
}

export function makeShareSlug(): string {
  const alphabet = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(10);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let slug = '';
  for (let i = 0; i < bytes.length; i += 1) slug += alphabet[bytes[i] % alphabet.length];
  return slug;
}

/** Parse an ISO timestamp from an API request. Returns null for a missing or bad value. */
export function parseExpectedDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
