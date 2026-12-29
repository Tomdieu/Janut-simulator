import type { IncomingMessage, ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { authenticateMcpOAuthToken } from '../src/lib/mcp/backend.js';
import {
  getMcpOAuthChallenge,
  isPublicMcpRequest,
} from '../src/lib/mcp/oauth.js';
import {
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
} from '../src/lib/mcp/service.js';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

function addCorsHeaders(response: ServerResponse) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  response.setHeader(
    'Access-Control-Allow-Headers',
    'Authorization, Content-Type, Mcp-Session-Id, Last-Event-ID, MCP-Protocol-Version',
  );
  response.setHeader(
    'Access-Control-Expose-Headers',
    'Mcp-Session-Id, MCP-Protocol-Version, WWW-Authenticate',
  );
}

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
      'Validate a complete flow scene without saving it. Fix every reported error and rerun validation until ok is true before calling update_flow.',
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
      'Replace a flow you own with a complete scene. Call validate_flow first; scene.id must equal sceneId. After saving, call get_flow and verify nodes and edges persisted.',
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
    description: 'Compile a flow into dry-run step records. HTTP requests are never sent.',
    inputSchema: z.object({ scene: z.unknown() }),
  }, async ({ scene }) => result(runFlow(scene)));

  return server;
}

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(body));
}

export default async function handler(request: VercelRequest, response: ServerResponse) {
  addCorsHeaders(response);
  if (request.method === 'OPTIONS') {
    response.statusCode = 204;
    response.end();
    return;
  }

  let ownerId = '';
  if (!isPublicMcpRequest(request.body)) {
    const authorization = request.headers.authorization;
    const token = typeof authorization === 'string'
      ? /^Bearer\s+(.+)$/i.exec(authorization)?.[1]?.trim() || ''
      : '';
    const challenge = getMcpOAuthChallenge();
    if (!token) {
      response.setHeader('WWW-Authenticate', challenge);
      sendJson(response, 401, { error: 'OAuth authorization is required.' });
      return;
    }

    try {
      ownerId = await authenticateMcpOAuthToken(token) || '';
    } catch (error) {
      console.error('MCP OAuth authentication failed:', error);
      sendJson(response, 500, { error: 'Could not authenticate MCP request.' });
      return;
    }
    if (!ownerId) {
      response.setHeader('WWW-Authenticate', getMcpOAuthChallenge('invalid_token'));
      sendJson(response, 401, { error: 'The Clerk OAuth token is invalid or expired.' });
      return;
    }
  }

  const server = createMcpServer(ownerId);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  try {
    await server.connect(transport);
    await transport.handleRequest(request, response, request.body);
  } catch (error) {
    console.error('MCP request failed:', error);
    if (!response.headersSent) sendJson(response, 500, { error: 'MCP request failed.' });
  } finally {
    await server.close();
  }
}
