import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  changeFlowId,
  createFlow,
  deleteFlow,
  getFlow,
  getFlowSchema,
  layoutScene,
  listFlows,
  runFlow,
  shareFlow,
  updateFlow,
  validateFlow,
} from './service';

export function createMcpServer(ownerId: string) {
  const server = new McpServer(
    { name: 'janut-simulator', version: '1.0.0' },
    {
      instructions:
        'Manage the authenticated user’s Janut Simulator flows. Before generating or editing a simulation, call get_flow_schema and follow its aiGeneration prompt and workflow. New flows are blank shells; validate the complete scene before update_flow, then call get_flow and verify the saved nodes and edges. Flow runs are always dry-run.',
    },
  );
  const result = (value: unknown) => ({
    content: [{ type: 'text' as const, text: JSON.stringify(value) ?? 'null' }],
  });

  server.registerTool('get_flow_schema', {
    description:
      'Read the full Janut scene schema and AI generation prompt before creating or editing a simulation. Includes the required validate, save, and persistence-verification workflow.',
    inputSchema: z.object({}),
  }, async () => result(getFlowSchema()));

  server.registerTool('validate_flow', {
    description:
      'Validate a complete flow scene without saving it. Fix every reported error and rerun validation until ok is true before calling update_flow. Warnings do not block saving.',
    inputSchema: z.object({ scene: z.unknown() }),
  }, async ({ scene }) => result(validateFlow(scene)));

  server.registerTool('create_flow', {
    description:
      'Create and save an empty flow shell only. It has no nodes or edges until a complete scene is validated and saved with update_flow.',
    inputSchema: z.object({
      title: z.string().max(120).optional(),
      flowchartType: z.enum(['process', 'swimlane', 'dfd', 'system']).optional(),
    }),
  }, async ({ title, flowchartType }) =>
    result(await createFlow(ownerId, title, flowchartType)));

  server.registerTool('update_flow', {
    description:
      'Replace a flow you own with a complete scene. Call validate_flow first; scene.id must equal sceneId. Warnings do not block saving; errors do. The response includes verification with node and edge counts. After saving, call get_flow to verify nodes and edges persisted.',
    inputSchema: z.object({
      sceneId: z.string().min(1),
      scene: z.record(z.string(), z.unknown()),
    }),
  }, async ({ sceneId, scene }) => result(await updateFlow(ownerId, sceneId, scene)));

  server.registerTool('get_flow', {
    description: 'Load a flow owned by your account.',
    inputSchema: z.object({ sceneId: z.string().min(1) }),
  }, async ({ sceneId }) => result(await getFlow(ownerId, sceneId)));

  server.registerTool('list_flows', {
    description: 'List your saved flows. Use nextCursor for the next page.',
    inputSchema: z.object({
      cursor: z.string().optional(),
      limit: z.number().int().min(1).max(100).default(50),
    }),
  }, async ({ cursor, limit }) => result(await listFlows(ownerId, cursor, limit)));

  server.registerTool('change_flow_id', {
    description:
      'Change the id of a flow you own. Copies the flow to a new id and deletes the old id. If newSceneId is omitted, a new sim-<uuid> id is generated. Share links keep working.',
    inputSchema: z.object({
      sceneId: z.string().min(1),
      newSceneId: z.string().min(1).max(128).optional(),
    }),
  }, async ({ sceneId, newSceneId }) => result(await changeFlowId(ownerId, sceneId, newSceneId)));

  server.registerTool('delete_flow', {
    description: 'Delete a flow owned by your account.',
    inputSchema: z.object({ sceneId: z.string().min(1) }),
  }, async ({ sceneId }) => result(await deleteFlow(ownerId, sceneId)));

  server.registerTool('share_flow', {
    description: 'Publish a flow you own and return its public share URL.',
    inputSchema: z.object({ sceneId: z.string().min(1) }),
  }, async ({ sceneId }) => result(await shareFlow(ownerId, sceneId)));

  server.registerTool('layout_flow', {
    description:
      'Calculate node positions for a valid scene. Returns a positions map only; apply those coordinates to the scene nodes yourself before calling update_flow.',
    inputSchema: z.object({ scene: z.unknown() }),
  }, async ({ scene }) => result(layoutScene(scene)));

  server.registerTool('run_flow', {
    description:
      'Compile a flow into dry-run step records. HTTP requests are never sent. Pass scene to test a scene directly, or sceneId to test the latest saved flow. Use sceneId after update_flow to avoid testing an old copy.',
    inputSchema: z.object({
      scene: z.unknown().optional(),
      sceneId: z.string().min(1).optional(),
    }),
  }, async ({ scene, sceneId }) => {
    if (sceneId) {
      const saved = await getFlow(ownerId, sceneId);
      return result(runFlow(saved.scene));
    }
    if (scene === undefined) throw new Error('Provide scene or sceneId.');
    return result(runFlow(scene));
  });

  return server;
}
