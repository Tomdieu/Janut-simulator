import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import type {
  FlowEdge,
  FlowNode,
  HttpRequestConfig,
  HttpRequestNode,
  Scene,
} from '../src/types/flow';
import { SimulationCompiler } from '../src/engine/simulationEngine';
import type { HttpTransport, HttpTransportRequest } from '../src/engine/httpRequest';

const pos = { x: 0, y: 0 };

const start = (id = 'start'): FlowNode => ({
  id,
  type: 'start_end',
  subType: 'start',
  title: 'Start',
  position: pos,
});

const end = (id = 'end'): FlowNode => ({
  id,
  type: 'start_end',
  subType: 'end',
  title: 'End',
  position: pos,
});

const edge = (
  id: string,
  source: string,
  target: string,
  sourcePort: FlowEdge['sourcePort'] = 'out',
  targetPort: FlowEdge['targetPort'] = 'in'
): FlowEdge => ({ id, sourceNodeId: source, sourcePort, targetNodeId: target, targetPort });

function httpNode(id: string, request: Partial<HttpRequestConfig> = {}): HttpRequestNode {
  return {
    id,
    type: 'http_request',
    title: `Call ${id}`,
    position: pos,
    request: {
      method: 'GET',
      url: 'https://api.example.com/items',
      headers: [],
      queryParams: [],
      bodyMode: 'none',
      body: '',
      auth: { mode: 'none' },
      timeoutMs: 10000,
      responseFormat: 'auto',
      responseVariable: 'response',
      mock: { enabled: false, status: 200, body: '' },
      failOnHttpError: false,
      ...request,
    },
  };
}

function scene(id: string, nodes: FlowNode[], edges: FlowEdge[]): Scene {
  return {
    id,
    title: 'HTTP test',
    subtitle: '',
    description: '',
    category: 'Custom',
    flowchartType: 'process',
    nodes,
    edges,
  };
}

function simpleScene(node: HttpRequestNode): Scene {
  return scene(
    'http-simple',
    [start(), node, end()],
    [edge('e1', 'start', node.id), edge('e2', node.id, 'end')]
  );
}

interface TransportLog {
  calls: HttpTransportRequest[];
  transport: HttpTransport;
}

function transportReturning(response: {
  status: number;
  statusText?: string;
  headers?: Record<string, string>;
  text: string;
}): TransportLog {
  const calls: HttpTransportRequest[] = [];
  return {
    calls,
    transport: async (request) => {
      calls.push(request);
      return response;
    },
  };
}

test('a successful request records status, duration and the response object', async () => {
  const log = transportReturning({
    status: 200,
    statusText: 'OK',
    headers: { 'content-type': 'application/json', authorization: 'secret-token' },
    text: '{"id":"abc","items":[1,2]}',
  });
  const node = httpNode('call');
  const steps = await SimulationCompiler.compileSceneAsync(simpleScene(node), {
    transport: log.transport,
  });

  assert.equal(log.calls.length, 1);
  const step = steps.find((s) => s.nodeId === 'call');
  assert.ok(step);
  assert.equal(step!.status, 'success');
  assert.equal(step!.outputValues?.status, 200);
  assert.equal(step!.outputValues?.executed, true);
  assert.ok((step!.outputValues?.durationMs as number) >= 0);

  const response = step!.variablesSnapshot!.response as Record<string, any>;
  assert.equal(response.status, 200);
  assert.equal(response.ok, true);
  assert.equal(response.body.id, 'abc');
  // Response headers are redacted in the step record.
  assert.equal(response.headers.authorization, '***');
});

test('a network failure fails the step and the run continues', async () => {
  const log: TransportLog = {
    calls: [],
    transport: async (request) => {
      log.calls.push(request);
      throw new Error('socket closed');
    },
  };
  const steps = await SimulationCompiler.compileSceneAsync(simpleScene(httpNode('call')), {
    transport: log.transport,
  });

  const step = steps.find((s) => s.nodeId === 'call');
  assert.equal(step!.status, 'failed');
  assert.equal((step!.variablesSnapshot!.response as any).status, 0);
  assert.equal((step!.variablesSnapshot!.response as any).ok, false);
  assert.match(step!.issues?.[0]?.message || '', /failed before a response/i);
  assert.ok(steps.some((s) => s.nodeId === 'end'), 'flow reaches the end node');
});

test('auth failures are captured and can fail the step', async () => {
  const withFailure = transportReturning({ status: 401, text: '{"error":"bad key"}' });
  const node = httpNode('call', {
    auth: { mode: 'bearer', credentialRef: 'api_key' },
    failOnHttpError: true,
  });
  const steps = await SimulationCompiler.compileSceneAsync(simpleScene(node), {
    transport: withFailure.transport,
    credentials: (ref) => (ref === 'api_key' ? 'super-secret-value' : null),
  });

  const step = steps.find((s) => s.nodeId === 'call');
  assert.equal(step!.status, 'failed');
  assert.equal((step!.variablesSnapshot!.response as any).status, 401);
  assert.match(step!.issues?.[0]?.message || '', /HTTP 401/);

  // The secret goes to the Auth header, but never into the step record.
  assert.equal(withFailure.calls[0].headers.Authorization, 'Bearer super-secret-value');
  assert.ok(!JSON.stringify(step).includes('super-secret-value'));
});

test('a 4xx response is a warning when failOnHttpError is off', async () => {
  const log = transportReturning({ status: 404, text: 'missing' });
  const steps = await SimulationCompiler.compileSceneAsync(simpleScene(httpNode('call')), {
    transport: log.transport,
  });
  const step = steps.find((s) => s.nodeId === 'call');
  assert.equal(step!.status, 'warning');
  assert.equal((step!.variablesSnapshot!.response as any).status, 404);
});

test('a timeout fails the step', async () => {
  const transport: HttpTransport = (request) =>
    new Promise((_resolve, reject) => {
      request.signal?.addEventListener('abort', () => {
        const err = new Error('aborted');
        err.name = 'AbortError';
        reject(err);
      });
    });
  const node = httpNode('call', { timeoutMs: 1000 });
  const steps = await SimulationCompiler.compileSceneAsync(simpleScene(node), { transport });
  const step = steps.find((s) => s.nodeId === 'call');
  assert.equal(step!.status, 'failed');
  assert.match(step!.issues?.[0]?.message || '', /timed out/i);
});

test('an invalid response format is reported but the status is kept', async () => {
  const log = transportReturning({ status: 200, text: '<html>not json</html>' });
  const node = httpNode('call', { responseFormat: 'json' });
  const steps = await SimulationCompiler.compileSceneAsync(simpleScene(node), {
    transport: log.transport,
  });
  const step = steps.find((s) => s.nodeId === 'call');
  assert.equal(step!.status, 'failed');
  assert.equal((step!.variablesSnapshot!.response as any).status, 200);
  assert.match(step!.issues?.[0]?.message || '', /not valid JSON/i);
});

test('dynamic URL, headers, query and body use variables', async () => {
  const log = transportReturning({ status: 201, text: '{"ok":true}' });
  const call = httpNode('call', {
    method: 'POST',
    url: 'https://api.example.com/orders/{{orderId}}',
    headers: [{ key: 'X-Tier', value: '{{tier}}' }],
    queryParams: [{ key: 'source', value: 'sim-{{orderId}}' }],
    bodyMode: 'json',
    body: '{ "amount": {{orderAmount}} }',
  });
  const input: FlowNode = {
    id: 'input',
    type: 'input_output',
    ioType: 'input',
    resourceType: 'api_payload',
    title: 'Input',
    position: pos,
    declaredVariables: [
      { id: 'v1', name: 'orderId', type: 'string', initialValue: 'A-42' },
      { id: 'v2', name: 'orderAmount', type: 'number', initialValue: 250 },
      { id: 'v3', name: 'tier', type: 'string', initialValue: 'gold' },
    ],
  };
  const s = scene(
    'dynamic',
    [start(), input, call, end()],
    [edge('e1', 'start', 'input'), edge('e2', 'input', 'call'), edge('e3', 'call', 'end')]
  );

  await SimulationCompiler.compileSceneAsync(s, { transport: log.transport });
  const request = log.calls[0];
  assert.equal(request.url, 'https://api.example.com/orders/A-42?source=sim-A-42');
  assert.equal(request.headers['X-Tier'], 'gold');
  assert.equal(request.headers['Content-Type'], 'application/json');
  assert.equal(request.body, '{ "amount": 250 }');
});

test('decision nodes branch on the HTTP response', async () => {
  const decision: FlowNode = {
    id: 'decision',
    type: 'decision',
    ruleType: 'binary_branch',
    title: 'Failed?',
    position: pos,
    conditionExpression: 'response.status >= 400',
  };
  const call = httpNode('call');
  const log = transportReturning({ status: 500, text: '{"error":"boom"}' });
  const s = scene(
    'branch',
    [start(), call, decision, end('end-ok'), end('end-bad')],
    [
      edge('e1', 'start', 'call'),
      edge('e2', 'call', 'decision'),
      edge('e3', 'decision', 'end-bad', 'out_true'),
      edge('e4', 'decision', 'end-ok', 'out_false'),
    ]
  );

  const steps = await SimulationCompiler.compileSceneAsync(s, { transport: log.transport });
  const decisionStep = steps.find((step) => step.nodeId === 'decision');
  assert.equal(decisionStep!.branchTaken, 'true');
  assert.ok(steps.some((step) => step.nodeId === 'end-bad'));
  assert.ok(!steps.some((step) => step.nodeId === 'end-ok'));
});

test('localhost and private addresses are blocked before any request', async () => {
  const blocked = ['http://localhost:3000/health', 'http://127.0.0.1/api', 'http://192.168.1.10/x'];
  for (const url of blocked) {
    const log = transportReturning({ status: 200, text: '{}' });
    const steps = await SimulationCompiler.compileSceneAsync(simpleScene(httpNode('call', { url })), {
      transport: log.transport,
    });
    const step = steps.find((s) => s.nodeId === 'call');
    assert.equal(log.calls.length, 0, `${url} must not be sent`);
    assert.equal(step!.status, 'failed');
    assert.match(step!.issues?.[0]?.message || '', /private network|localhost/i);
  }
});

test('secret headers in the node are rejected', async () => {
  const log = transportReturning({ status: 200, text: '{}' });
  const node = httpNode('call', {
    headers: [{ key: 'Authorization', value: 'Bearer plain-secret' }],
  });
  const steps = await SimulationCompiler.compileSceneAsync(simpleScene(node), {
    transport: log.transport,
  });
  const step = steps.find((s) => s.nodeId === 'call');
  assert.equal(log.calls.length, 0);
  assert.equal(step!.status, 'failed');
  assert.match(step!.issues?.[0]?.message || '', /credential/i);
});

test('a missing credential blocks the request', async () => {
  const log = transportReturning({ status: 200, text: '{}' });
  const node = httpNode('call', { auth: { mode: 'bearer', credentialRef: 'not_saved' } });
  const steps = await SimulationCompiler.compileSceneAsync(simpleScene(node), {
    transport: log.transport,
    credentials: () => null,
  });
  const step = steps.find((s) => s.nodeId === 'call');
  assert.equal(log.calls.length, 0);
  assert.match(step!.issues?.[0]?.message || '', /No secret is stored/i);
});

test('mock mode returns a configured response without the network', async () => {
  const log = transportReturning({ status: 200, text: '{}' });
  const node = httpNode('call', {
    mock: { enabled: true, status: 503, body: '{"queued":true}' },
  });
  const steps = await SimulationCompiler.compileSceneAsync(simpleScene(node), {
    transport: log.transport,
  });
  const step = steps.find((s) => s.nodeId === 'call');
  assert.equal(log.calls.length, 0);
  assert.equal(step!.outputValues?.mocked, true);
  assert.equal((step!.variablesSnapshot!.response as any).status, 503);
  assert.equal((step!.variablesSnapshot!.response as any).body.queued, true);
});

test('execution history keeps every HTTP step in order', async () => {
  const log = transportReturning({ status: 200, text: '{"ok":true}' });
  const first = httpNode('first');
  const second = httpNode('second', { url: 'https://api.example.com/second' });
  const s = scene(
    'history',
    [start(), first, second, end()],
    [edge('e1', 'start', 'first'), edge('e2', 'first', 'second'), edge('e3', 'second', 'end')]
  );

  const steps = await SimulationCompiler.compileSceneAsync(s, { transport: log.transport });
  const httpSteps = steps.filter((step) => step.nodeType === 'http_request');
  assert.equal(httpSteps.length, 2);
  assert.deepEqual(
    httpSteps.map((step) => step.nodeId),
    ['first', 'second']
  );
  assert.equal(log.calls.length, 2);
  assert.deepEqual(
    httpSteps.map((step) => step.outputValues?.status),
    [200, 200]
  );
});

test('the synchronous preview compile sends nothing', () => {
  const steps = SimulationCompiler.compileScene(simpleScene(httpNode('call')));
  const step = steps.find((s) => s.nodeId === 'call');
  assert.equal(step!.outputValues?.executed, false);
  assert.match(step!.detail, /sent when the simulation starts/i);
});
