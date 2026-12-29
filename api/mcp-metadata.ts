import type { IncomingMessage, ServerResponse } from 'node:http';
import { env } from 'node:process';
import {
  getClerkAuthorizationServer,
  MCP_RESOURCE_URL,
} from '../src/lib/mcp/oauth.js';

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(body));
}

export default function handler(request: IncomingMessage, response: ServerResponse) {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (request.method === 'OPTIONS') {
    response.statusCode = 204;
    response.end();
    return;
  }
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET, OPTIONS');
    sendJson(response, 405, { error: 'Method not allowed.' });
    return;
  }

  const publishableKey = env.CLERK_PUBLISHABLE_KEY || env.VITE_CLERK_PUBLISHABLE_KEY;
  if (!publishableKey) {
    sendJson(response, 500, { error: 'Clerk OAuth is not configured on the server.' });
    return;
  }

  try {
    response.setHeader('Cache-Control', 'public, max-age=300');
    sendJson(response, 200, {
      resource: MCP_RESOURCE_URL,
      authorization_servers: [getClerkAuthorizationServer(publishableKey)],
    });
  } catch (error) {
    console.error('Could not generate MCP OAuth metadata:', error);
    sendJson(response, 500, { error: 'Could not generate MCP OAuth metadata.' });
  }
}
