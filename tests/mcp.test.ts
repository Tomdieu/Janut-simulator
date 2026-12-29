import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMcpServer } from '../api/mcp';
import {
  getClerkAuthorizationServer,
  getMcpOAuthChallenge,
  isPublicMcpRequest,
  MCP_RESOURCE_URL,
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

test('OAuth metadata uses the Clerk instance host from its publishable key', () => {
  assert.equal(
    getClerkAuthorizationServer('pk_test_Y2xlcmsuZXhhbXBsZS5jb20k'),
    'https://clerk.example.com',
  );
  assert.match(getMcpOAuthChallenge(), /scope="openid"/);
  assert.match(getMcpOAuthChallenge('invalid_token'), /error="invalid_token"/);
  assert.throws(() => getClerkAuthorizationServer('not-a-publishable-key'));
  assert.equal(MCP_RESOURCE_URL, 'https://janut-simulator.vercel.app/api/mcp');
});

test('MCP initialization and tool discovery are public, but tool calls require OAuth', () => {
  assert.equal(isPublicMcpRequest({ jsonrpc: '2.0', method: 'initialize' }), true);
  assert.equal(isPublicMcpRequest({ jsonrpc: '2.0', method: 'tools/list' }), true);
  assert.equal(isPublicMcpRequest({ jsonrpc: '2.0', method: 'tools/call' }), false);
  assert.equal(
    isPublicMcpRequest([
      { jsonrpc: '2.0', method: 'initialize' },
      { jsonrpc: '2.0', method: 'tools/call' },
    ]),
    false,
  );
  assert.equal(isPublicMcpRequest(undefined), false);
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
