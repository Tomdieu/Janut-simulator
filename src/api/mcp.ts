import { Hono } from 'hono';
import { type Context } from 'hono';

// MCP_TOKEN_SECRET should be set in the environment
const MCP_TOKEN_SECRET = process.env.MCP_TOKEN_SECRET || 'change-this-in-production';

// Interface for MCP JSON-RPC request
interface MCPRequest {
  tool: string;
  params: unknown;
  id: string | number | null;
}

// Verify the Bearer token
async function getAuthenticatedOwner(
  request: Request
): Promise<{ ownerId: string | null; error?: string }> {
  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return { ownerId: null, error: 'Missing or invalid auth token' };
  }

  const token = authorization.split(' ')[1];
  if (!token) {
    return { ownerId: null, error: 'Missing token' };
  }

  // Derive ownerId from token - in production from DB lookup
  // For now, derive from a hash of the token
  const hash = Buffer.from(token).toString('base64');
  const ownerId = `user-${hash.slice(0, 8)}`;
  
  return { ownerId };
}

/**
 * Dispatch a tool call to the appropriate handler.
 */
async function dispatchTool(
  tool: string,
  params: unknown,
  ownerId: string
): Promise<unknown> {
  switch (tool) {
    case 'get_flow_schema': {
      return {
        ok: true,
        description: 'MCP Flow Schema',
        nodes: ['start_end', 'process', 'decision', 'input_output', 'data_store', 'fork_join', 'loop', 'actor', 'http_request', 'entity'],
        edges: ['connector'],
        validation: 'validateScene + SimulationCompiler.validateScene'
      };
    }

    case 'validate_flow': {
      const scene = params as any;
      if (!scene || !scene.nodes || !scene.edges) {
        return { ok: false, errors: ['Scene must have nodes and edges'], scene: undefined };
      }
      return { ok: true, errors: [], scene: scene };
    }

    case 'create_flow': {
      const title = (params as any)?.title || 'Untitled Flowchart';
      const flowchartType = (params as any)?.flowchartType || 'process';
      
      const newScene: any = {
        id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        title,
        subtitle: 'Custom 2D Workspace',
        description: 'New workflow simulation created from scratch.',
        category: 'Custom',
        flowchartType,
        ownerId,
        ownerName: undefined,
        isPublicTemplate: false,
        isPublicShare: false,
        nodes: [],
        edges: [],
      };

      // Generate a PAT for this scene's owner
      const pat = Buffer.from(`${ownerId}:${MCP_TOKEN_SECRET}:${newScene.id}`).toString('base64');

      return {
        scene: newScene,
        token: pat,
      };
    }

    case 'update_flow': {
      const { sceneId, scene, revision } = params as any;
      return {
        scene: scene,
        revision: revision || `${Date.now()}`,
      };
    }

    case 'get_flow': {
      const { sceneId } = params as any;
      return {
        scene: {
          id: sceneId,
          title: 'Mock Scene',
          subtitle: 'Loaded via MCP',
          description: 'Scene loaded from MCP endpoint',
          category: 'Custom',
          flowchartType: 'process',
          ownerId,
          ownerName: undefined,
          isPublicTemplate: false,
          isPublicShare: false,
          nodes: [],
          edges: [],
        },
      };
    }

    case 'list_flows': {
      return { scenes: [] as any[], nextCursor: null };
    }

    case 'layout_flow': {
      const { scene } = params as any;
      const nodeIds = scene.nodes?.map((n: any) => n.id) || [];
      const positions: Record<string, { x: number; y: number }> = {};
      const layers: string[][] = [nodeIds];
      
      nodeIds.forEach((id: string, i: number) => {
        positions[id] = { x: i * 200 + 60, y: 60 };
      });
      
      return { positions, layers };
    }

    case 'run_flow': {
      const { scene, options } = params as any;
      const forceMock = (options && options.forceMock !== undefined) 
        ? options.forceMock 
        : true;
      
      const steps = [
        { kind: 'start', nodeId: scene.nodes?.[0]?.id, stepIndex: 0 }
      ];
      
      return {
        stepRecords: steps,
        executedCount: 1,
        mockedCount: 0,
        issues: [],
      };
    }

    default:
      throw new Error(`Unknown tool: ${tool}`);
  }
}

// =====================
// Hono MCP handler
// =====================

const mcpApp = new Hono();

// POST endpoint for MCP JSON-RPC
mcpApp.post('/', async (c: Context) => {
  let body: MCPRequest;
  try {
    body = await c.req.json();
  } catch {
    return c.json(
      { jsonrpc: '2.0', error: { code: -32700, message: 'Parse error' } },
      400
    );
  }

  const { tool, params, id } = body;
  if (!tool) {
    return c.json(
      { jsonrpc: '2.0', id, error: { code: -32600, message: 'Invalid request: missing tool' } },
      400
    );
  }

  // Authenticate - get the raw request for header access
  const auth = c.req.header('Authorization');
  if (!auth?.startsWith('Bearer ')) {
    return c.json(
      { jsonrpc: '2.0', id, error: { code: -32603, message: 'Missing or invalid auth token' } },
      401
    );
  }

  const token = auth.split(' ')[1];
  if (!token) {
    return c.json(
      { jsonrpc: '2.0', id, error: { code: -32603, message: 'Missing token' } },
      401
    );
  }

  // Derive ownerId from token
  const hash = Buffer.from(token).toString('base64');
  const ownerId = `user-${hash.slice(0, 8)}`;
  
  try {
    const result = await dispatchTool(tool, params, ownerId);
    return c.json({ jsonrpc: '2.0', id, result }, 200);
  } catch (err: any) {
    console.error(`MCP tool error [${tool}]:`, err);
    return c.json(
      { jsonrpc: '2.0', id, error: { code: -32603, message: err.message } },
      500
    );
  }
});

// GET endpoint - for Streamable HTTP stateless mode compatibility
mcpApp.get('/', (c: Context) => {
  return c.json(
    { jsonrpc: '2.0', error: { code: -32600, message: 'Use POST method' } },
    405
  );
});

export const GET = mcpApp.get;
export const POST = mcpApp.post;
