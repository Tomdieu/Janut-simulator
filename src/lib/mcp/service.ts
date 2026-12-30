import { randomBytes, randomUUID } from 'node:crypto';
import { AI_BASE_PROMPT } from '../../data/aiSimulationPrompt';
import { prisma } from '../prisma';
import { rowToScene, sceneToSaveData, SimulationRow } from '../simulationData';
import { compileSceneSteps } from './compiler';
import { layoutFlow } from './layout';
import { validateFlowScene } from './validation';
import type { FlowchartType, Scene } from '../../types/flow';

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
        'Call validate_flow with the complete scene. If ok is false, fix every reported error and validate again. Do not save an invalid scene. Warnings in a successful result do not block saving; improve them when practical.',
        'layout_flow returns a positions map only and does not change or save the scene. If used, copy each returned position into its matching scene node before validation and saving.',
        'Call update_flow with sceneId and the complete validated scene. The scene.id must equal sceneId. To change a flow id, call change_flow_id after the flow is saved.',
        'After update_flow, call get_flow and verify the saved node and edge counts and ids. Do not claim success based only on the update response.',
        'Run run_flow as a dry-run to check the default path reaches an end. HTTP requests are never sent by run_flow. Pass sceneId to run_flow to test the saved flow, not an older local copy.',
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

  const row = await prisma.simulation.create({
    data: { id: scene.id, ownerId, ...sceneToSaveData(scene, ownerId) } as never,
  });
  return { scene: rowToScene(row as SimulationRow) };
}

export async function updateFlow(ownerId: string, sceneId: string, input: unknown) {
  const scene = requireValidScene(input);
  if (scene.id !== sceneId) throw new Error('scene.id must match sceneId.');

  const result = await prisma.simulation.updateMany({
    where: { id: sceneId, ownerId },
    data: sceneToSaveData(scene, ownerId) as never,
  });
  if (result.count === 0) throw new Error('Flow not found or you do not own it.');

  const row = await prisma.simulation.findUnique({ where: { id: sceneId } });
  if (!row) throw new Error('Flow not found or you do not own it.');
  const savedScene = rowToScene(row as SimulationRow);
  const ids = (list: Array<{ id: string }>) => list.map((item) => item.id).sort().join('|');
  const nodeIdsMatch = ids(scene.nodes) === ids(savedScene.nodes);
  const edgeIdsMatch = ids(scene.edges) === ids(savedScene.edges);
  if (!nodeIdsMatch || !edgeIdsMatch) {
    throw new Error(
      'The saved flow does not match the scene you sent. Call get_flow and update_flow again.',
    );
  }
  return {
    scene: savedScene,
    verification: {
      saved: true,
      sceneId,
      nodeCount: savedScene.nodes.length,
      edgeCount: savedScene.edges.length,
    },
  };
}

export async function getFlow(ownerId: string, sceneId: string) {
  const row = await prisma.simulation.findFirst({ where: { id: sceneId, ownerId } });
  if (!row) throw new Error('Flow not found or you do not own it.');
  return { scene: rowToScene(row as SimulationRow) };
}

export async function listFlows(ownerId: string, cursor?: string, limit = 50) {
  const offset = cursor ? Number(cursor) : 0;
  if (!Number.isSafeInteger(offset) || offset < 0) throw new Error('cursor must be a non-negative integer.');

  const rows = await prisma.simulation.findMany({
    where: { ownerId },
    orderBy: { updatedAt: 'desc' },
    skip: offset,
    take: limit + 1,
  });
  const hasMore = rows.length > limit;
  return {
    scenes: rows.slice(0, limit).map((row) => rowToScene(row as SimulationRow)),
    nextCursor: hasMore ? String(offset + limit) : null,
  };
}

export async function changeFlowId(ownerId: string, sceneId: string, newSceneId?: string) {
  const row = await prisma.simulation.findFirst({ where: { id: sceneId, ownerId } });
  if (!row) throw new Error('Flow not found or you do not own it.');

  const nextId = (newSceneId ?? `sim-${randomUUID()}`).trim();
  if (!nextId) throw new Error('newSceneId must not be empty.');
  if (nextId.length > 128) throw new Error('newSceneId must be 128 characters or fewer.');
  if (nextId === sceneId) throw new Error('newSceneId must be different from sceneId.');

  const existing = await prisma.simulation.findUnique({ where: { id: nextId } });
  if (existing) throw new Error('A flow with this id already exists.');

  const scene: Scene = { ...rowToScene(row as SimulationRow), id: nextId, ownerId };
  const data = sceneToSaveData(scene, ownerId);
  await prisma.$transaction([
    prisma.simulation.create({
      data: {
        id: nextId,
        ownerId,
        ...data,
        isPublic: row.isPublic,
        shareSlug: row.shareSlug,
        createdAt: row.createdAt,
      } as never,
    }),
    prisma.simulation.delete({ where: { id: sceneId } }),
  ]);

  return {
    previousSceneId: sceneId,
    scene: {
      ...scene,
      isPublicShare: Boolean(row.isPublic),
      shareSlug: row.shareSlug || undefined,
    },
  };
}

export async function deleteFlow(ownerId: string, sceneId: string) {
  const result = await prisma.simulation.deleteMany({ where: { id: sceneId, ownerId } });
  if (result.count === 0) throw new Error('Flow not found or you do not own it.');
  return { success: true };
}

export async function shareFlow(ownerId: string, sceneId: string) {
  const slug = randomBytes(9).toString('base64url');
  const result = await prisma.simulation.updateMany({
    where: { id: sceneId, ownerId },
    data: { isPublic: true, shareSlug: slug },
  });
  if (result.count === 0) throw new Error('Flow not found or you do not own it.');

  const siteUrl = process.env.SITE_URL || 'https://janut.vercel.app';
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
