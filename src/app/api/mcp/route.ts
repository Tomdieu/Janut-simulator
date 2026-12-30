import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { authenticateMcpToken } from '@/lib/mcp/backend';
import { getMcpAuthChallenge } from '@/lib/mcp/oauth';
import { createMcpServer } from '@/lib/mcp/server';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':
    'Authorization, Content-Type, Mcp-Session-Id, Last-Event-ID, MCP-Protocol-Version',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, MCP-Protocol-Version, WWW-Authenticate',
  'Cache-Control': 'no-store',
};

function withCors(response: Response): Response {
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    response.headers.set(key, value);
  }
  return response;
}

function jsonResponse(status: number, body: unknown, extraHeaders?: Record<string, string>) {
  const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8' });
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) headers.set(key, value);
  }
  return withCors(new Response(JSON.stringify(body), { status, headers }));
}

function bearerToken(request: Request): string {
  const authorization = request.headers.get('authorization');
  if (!authorization) return '';
  return /^Bearer\s+(.+)$/i.exec(authorization)?.[1]?.trim() || '';
}

async function handle(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return withCors(new Response(null, { status: 204 }));
  }

  // Every MCP request needs a bearer token. Without one, the 401 challenge points
  // MCP clients (ChatGPT, Claude, Claude Code, Cursor) to the OAuth metadata.
  const token = bearerToken(request);
  if (!token) {
    return jsonResponse(
      401,
      { error: 'A bearer token is required.' },
      { 'WWW-Authenticate': getMcpAuthChallenge() }
    );
  }

  let ownerId = '';
  try {
    ownerId = (await authenticateMcpToken(token)) || '';
  } catch (error) {
    console.error('MCP token authentication failed:', error);
    return jsonResponse(500, { error: 'Could not authenticate MCP request.' });
  }
  if (!ownerId) {
    return jsonResponse(
      401,
      { error: 'The MCP bearer token is invalid, expired, or revoked.' },
      { 'WWW-Authenticate': getMcpAuthChallenge('invalid_token') }
    );
  }

  const server = createMcpServer(ownerId);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request);
    return withCors(response);
  } catch (error) {
    console.error('MCP request failed:', error);
    return jsonResponse(500, { error: 'MCP request failed.' });
  } finally {
    await server.close();
  }
}

export const GET = handle;
export const POST = handle;
export const DELETE = handle;
export const OPTIONS = handle;
