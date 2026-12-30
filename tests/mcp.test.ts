import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMcpServer } from '../src/lib/mcp/server';
import {
  authorizationServerMetadata,
  getMcpAuthChallenge,
  isValidRedirectUri,
  MCP_RESOURCE_URL,
  protectedResourceMetadata,
  verifyPkceS256,
} from '../src/lib/mcp/oauth';

function getTextContent(content: unknown): string {
  if (!Array.isArray(content)) return '';
  return content
    .map((item) => {
      if (typeof item !== 'object' || item === null || !('text' in item)) return '';
      return typeof item.text === 'string' ? item.text : '';
    })
    .join('\n');
}

test('MCP bearer challenges point clients to the OAuth metadata and describe token errors', () => {
  const challenge = getMcpAuthChallenge();
  assert.match(challenge, /^Bearer realm="janut-simulator"/);
  assert.match(
    challenge,
    /resource_metadata="https:\/\/janut\.vercel\.app\/\.well-known\/oauth-protected-resource"/,
  );
  assert.match(getMcpAuthChallenge('invalid_token'), /error="invalid_token"/);
  assert.equal(MCP_RESOURCE_URL, 'https://janut.vercel.app/api/mcp');
});

test('MCP OAuth metadata advertises the resource, issuer, PKCE, and registration', () => {
  const resource = protectedResourceMetadata();
  assert.equal(resource.resource, 'https://janut.vercel.app/api/mcp');
  assert.deepEqual(resource.authorization_servers, ['https://janut.vercel.app']);

  const server = authorizationServerMetadata();
  assert.equal(server.issuer, 'https://janut.vercel.app');
  assert.equal(server.authorization_endpoint, 'https://janut.vercel.app/oauth/authorize');
  assert.equal(server.token_endpoint, 'https://janut.vercel.app/api/oauth/token');
  assert.equal(server.registration_endpoint, 'https://janut.vercel.app/api/oauth/register');
  assert.deepEqual(server.code_challenge_methods_supported, ['S256']);
  assert.ok(server.token_endpoint_auth_methods_supported.includes('none'));
});

test('OAuth redirect URIs must be https or localhost, and PKCE uses S256', () => {
  assert.equal(isValidRedirectUri('https://claude.ai/api/mcp/auth_callback'), true);
  assert.equal(isValidRedirectUri('http://localhost:1455/callback'), true);
  assert.equal(isValidRedirectUri('http://127.0.0.1:3000/cb'), true);
  assert.equal(isValidRedirectUri('http://example.com/cb'), false);
  assert.equal(isValidRedirectUri('https://example.com/cb#frag'), false);

  // RFC 7636 test vector.
  const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
  const challenge = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
  assert.equal(verifyPkceS256(verifier, challenge), true);
  assert.equal(verifyPkceS256('wrong-verifier', challenge), false);
});

test('MCP server negotiates the protocol and exposes its flow tools', async () => {
  const server = createMcpServer('test-owner');
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await server.connect(serverTransport);
  await client.connect(clientTransport);

  try {
    const { tools } = await client.listTools();
    assert.ok(tools.some((tool) => tool.name === 'get_flow_schema'));
    assert.ok(tools.some((tool) => tool.name === 'create_flow'));
    assert.ok(tools.some((tool) => tool.name === 'update_flow'));
    assert.ok(tools.some((tool) => tool.name === 'list_flows'));
    assert.ok(tools.some((tool) => tool.name === 'delete_flow'));
    assert.ok(tools.some((tool) => tool.name === 'change_flow_id'));

    const schema = await client.callTool({ name: 'get_flow_schema', arguments: {} });
    assert.equal(schema.isError, undefined);
    assert.match(getTextContent(schema.content), /nodeTypes/);
    assert.match(getTextContent(schema.content), /STRICT OUTPUT RULES/);
    assert.match(getTextContent(schema.content), /create_flow creates and saves an empty shell only/);
    assert.match(getTextContent(schema.content), /call get_flow and verify the saved node and edge counts/);
  } finally {
    await client.close();
    await server.close();
  }
});

test('validate_flow allows warnings and blocks errors', async () => {
  const server = createMcpServer('test-owner');
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await server.connect(serverTransport);
  await client.connect(clientTransport);

  try {
    const result = await client.callTool({
      name: 'validate_flow',
      arguments: {
        scene: {
          id: 'draft-flow',
          title: 'Draft flow',
          subtitle: 'Working copy',
          description: 'A scene with warnings but no blocking errors.',
          category: 'Custom',
          flowchartType: 'process',
          nodes: [
            {
              id: 'step-1',
              type: 'process',
              title: 'Do work',
              position: { x: 100, y: 100 },
            },
          ],
          edges: [],
        },
      },
    });
    assert.equal(result.isError, undefined);
    const text = getTextContent(result.content);
    assert.match(text, /"ok":true/);
    assert.match(text, /"warnings":\[/);
    assert.match(text, /No start node/);
  } finally {
    await client.close();
    await server.close();
  }
});

test('validate_flow is exposed as an MCP tool and returns scene validation errors', async () => {
  const server = createMcpServer('test-owner');
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await server.connect(serverTransport);
  await client.connect(clientTransport);

  try {
    const result = await client.callTool({
      name: 'validate_flow',
      arguments: {
        scene: {
          id: 'empty-flow',
          title: 'Empty flow',
          subtitle: 'No nodes',
          description: 'A structurally valid but empty flow.',
          category: 'Custom',
          flowchartType: 'process',
          nodes: [],
          edges: [],
        },
      },
    });
    assert.equal(result.isError, undefined);
    const text = getTextContent(result.content);
    assert.match(text, /"ok":false/);
    assert.match(text, /has no nodes yet/);
  } finally {
    await client.close();
    await server.close();
  }
});
