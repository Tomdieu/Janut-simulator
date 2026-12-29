import { randomBytes, randomUUID } from 'node:crypto';
import { env } from 'node:process';
import { AI_BASE_PROMPT } from '../../data/aiSimulationPrompt.js';
import { getMcpAdminClient } from './backend.js';
import { compileSceneSteps } from './compiler.js';
import { layoutFlow } from './layout.js';
import { validateFlowScene } from './validation.js';
import { validateScene } from '../sceneValidation.js';
import type { FlowchartType, Scene } from '../../types/flow';

interface SimulationRow {
  id: string;
  owner_id: string;
  title: string | null;
  subtitle: string | null;
  description: string | null;
  category: string | null;
  flowchart_type: string | null;
  data: unknown;
  is_public: boolean | null;
  share_slug: string | null;
  updated_at: string | null;
}

function toScene(row: SimulationRow): Scene {
  const validation = validateScene(row.data);
  if (!validation.ok || !validation.scene) {
    throw new Error(`Saved flow "${row.id}" contains invalid scene data.`);
  }
  const scene = validation.scene;
  return {
    ...scene,
    id: row.id,
    title: row.title || scene.title,
    subtitle: row.subtitle ?? scene.subtitle,
    description: row.description ?? scene.description,
    category: row.category ?? scene.category,
    flowchartType: (row.flowchart_type as FlowchartType) || scene.flowchartType,
    ownerId: row.owner_id,
    isPublicTemplate: false,
    isPublicShare: Boolean(row.is_public),
    shareSlug: row.share_slug || undefined,
    updatedAt: row.updated_at ?? scene.updatedAt,
  };
}

function toRow(scene: Scene, ownerId: string) {
  const savedScene: Scene = { ...scene, ownerId, isPublicTemplate: false };
  return {
    id: savedScene.id,
    owner_id: ownerId,
    title: savedScene.title,
    subtitle: savedScene.subtitle,
    description: savedScene.description,
    category: savedScene.category,
    flowchart_type: savedScene.flowchartType,
    data: savedScene,
  };
}

function requireValidScene(input: unknown): Scene {
  const validation = validateFlowScene(input);
  if (!validation.ok || !validation.scene) {
    throw new Error(`Invalid flow: ${validation.errors.join(' ')}`);
  }
  return validation.scene;
}

export function getFlowSchema() {
  return {
    description:
      'Janut Simulator scene-generation documentation. Read aiGeneration before creating or editing a simulation.',
    nodeTypes: [
      'start_end', 'process', 'decision', 'input_output', 'data_store',
      'fork_join', 'loop', 'actor', 'http_request', 'entity',
    ],
    legacyNodeTypes: ['action', 'condition'],
    edgeType: 'connector',
    aiGeneration: {
      prompt: AI_BASE_PROMPT,
      workflow: [
        'create_flow creates and saves an empty shell only; it does not generate nodes or edges.',
        'Build a complete scene using the exact scene id returned by create_flow. Include non-empty nodes and edges, valid numeric positions, unique ids, correct node-to-port connections, one start, at least one end, and a connected path.',
        'Call validate_flow with the complete scene. If ok is false, fix every reported error and validate again. Do not save an invalid scene.',
        'layout_flow returns a positions map only and does not change or save the scene. If used, copy each returned position into its matching scene node before validation and saving.',
        'Call update_flow with sceneId and the complete validated scene. The scene.id must equal sceneId.',
        'After update_flow, call get_flow and verify the saved node and edge counts and ids. Do not claim success based only on the update response.',
        'Run run_flow as a dry-run to check the default path reaches an end. HTTP requests are never sent by run_flow.',
        'When loading an existing flow into an already-open canvas, refresh or reopen it so the canvas can fit the updated scene.',
      ],
    },
  };
}

export function validateFlow(scene: unknown) {
  return validateFlowScene(scene);
}

export async function createFlow(
  ownerId: string,
  title = 'Untitled Flowchart',
  flowchartType: FlowchartType = 'process',
) {
  const scene: Scene = {
    id: `sim-${randomUUID()}`,
    title: title.trim() || 'Untitled Flowchart',
    subtitle: 'Custom 2D Multi-Axis Workspace',
    description: 'New workflow simulation created through MCP.',
    category: 'Custom',
    flowchartType,
    ownerId,
    isPublicTemplate: false,
    nodes: [],
    edges: [],
  };

  const { data, error } = await getMcpAdminClient()
    .from('simulations')
    .insert(toRow(scene, ownerId))
    .select('*')
    .single();

  if (error) throw new Error(`Could not create flow: ${error.message}`);
  return { scene: toScene(data as SimulationRow) };
}

export async function updateFlow(ownerId: string, sceneId: string, input: unknown) {
  const scene = requireValidScene(input);
  if (scene.id !== sceneId) throw new Error('scene.id must match sceneId.');

  const { data, error } = await getMcpAdminClient()
    .from('simulations')
    .update(toRow(scene, ownerId))
    .eq('id', sceneId)
    .eq('owner_id', ownerId)
    .select('*')
    .maybeSingle();

  if (error) throw new Error(`Could not update flow: ${error.message}`);
  if (!data) throw new Error('Flow not found or you do not own it.');
  return { scene: toScene(data as SimulationRow) };
}

export async function getFlow(ownerId: string, sceneId: string) {
  const { data, error } = await getMcpAdminClient()
    .from('simulations')
    .select('*')
    .eq('id', sceneId)
    .eq('owner_id', ownerId)
    .maybeSingle();

  if (error) throw new Error(`Could not load flow: ${error.message}`);
  if (!data) throw new Error('Flow not found or you do not own it.');
  return { scene: toScene(data as SimulationRow) };
}

export async function listFlows(ownerId: string, cursor?: string, limit = 50) {
  const offset = cursor ? Number(cursor) : 0;
  if (!Number.isSafeInteger(offset) || offset < 0) throw new Error('cursor must be a non-negative integer.');

  const { data, error } = await getMcpAdminClient()
    .from('simulations')
    .select('*')
    .eq('owner_id', ownerId)
    .order('updated_at', { ascending: false })
    .range(offset, offset + limit);

  if (error) throw new Error(`Could not list flows: ${error.message}`);
  const rows = (data || []) as SimulationRow[];
  const hasMore = rows.length > limit;
  return {
    scenes: rows.slice(0, limit).map(toScene),
    nextCursor: hasMore ? String(offset + limit) : null,
  };
}

export async function deleteFlow(ownerId: string, sceneId: string) {
  const { data, error } = await getMcpAdminClient()
    .from('simulations')
    .delete()
    .eq('id', sceneId)
    .eq('owner_id', ownerId)
    .select('id')
    .maybeSingle();

  if (error) throw new Error(`Could not delete flow: ${error.message}`);
  if (!data) throw new Error('Flow not found or you do not own it.');
  return { success: true };
}

export async function shareFlow(ownerId: string, sceneId: string) {
  const slug = randomBytes(9).toString('base64url');
  const { data, error } = await getMcpAdminClient()
    .from('simulations')
    .update({ is_public: true, share_slug: slug })
    .eq('id', sceneId)
    .eq('owner_id', ownerId)
    .select('id')
    .maybeSingle();

  if (error) throw new Error(`Could not share flow: ${error.message}`);
  if (!data) throw new Error('Flow not found or you do not own it.');

  const siteUrl = env.SITE_URL || 'https://janut-simulator.vercel.app';
  return { success: true, slug, url: `${siteUrl.replace(/\/$/, '')}/simulator?share=${slug}` };
}

export function layoutScene(input: unknown) {
  const scene = requireValidScene(input);
  return layoutFlow(scene);
}

export function runFlow(input: unknown) {
  const scene = requireValidScene(input);
  const stepRecords = compileSceneSteps(scene);
  return {
    stepRecords,
    executedCount: stepRecords.length,
    mockedCount: 0,
    issues: [],
    note: 'MCP runs are always dry-run; HTTP request nodes are not sent from the server.',
  };
}
