import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleDemo } from '@/lib/demo/handler';
import { readDemoBody } from '@/lib/demo/payload';
import { sameOrigin } from '@/lib/demo/socket.mjs';
import { readChannels, socketUrl } from '@/lib/openapi/channels';
import { demoMethods, demoRequest, runMcpDemo, mcpResult } from '@/api/services/mcpSandbox';

const origin = 'https://docs.example.test';
const versions = ['v1', 'v2'] as const;
type Version = (typeof versions)[number];
const request = (version: Version, path: string, init: RequestInit = {}) =>
  handleDemo(
    new Request(origin + '/sandbox/' + version + '/' + path, init),
    path.split('/'),
    version
  );
const event = { id: 'evt_test', type: 'user.created', user_id: 'usr_01HQ8X' };
const post = (payload: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: JSON.stringify(payload),
});

test('validates deliveries in both editions without storing or forwarding sender data', async () => {
  for (const version of versions) {
    const list = () => request(version, 'webhooks', { headers: { 'x-api-key': 'grantha_demo' } });
    assert.equal((await request(version, 'webhooks')).status, 401);
    const entries = await (await list()).json();
    assert.equal(entries[0].url, origin + '/sandbox/' + version + '/webhooks/test');
    assert.deepEqual(
      await (
        await request(version, 'webhooks', { headers: { authorization: 'Bearer grantha_demo' } })
      ).json(),
      entries
    );
    const receive = (value: unknown) => request(version, 'webhooks/test', post(value));
    const accepted = await receive({ ...event, ignore: 'do not echo' });
    assert.equal(accepted.status, 202);
    assert.match(accepted.headers.get('cache-control') ?? '', /no-store/);
    const receipt = await accepted.json();
    assert.ok(Number.isFinite(Date.parse(receipt.received_at)));
    assert.deepEqual(receipt, {
      accepted: true,
      event_id: event.id,
      user_id: event.user_id,
      received_at: receipt.received_at,
    });
    for (const bad of [
      undefined,
      null,
      [],
      { ...event, type: 'unknown' },
      { ...event, user_id: ' ' },
      { ...event, id: 2 },
    ])
      assert.equal((await receive(bad)).status, 400);
    assert.equal((await receive({ ...event, id: 'x'.repeat(32768) })).status, 413);
    assert.equal((await request(version, 'webhooks/test')).status, 404);
    assert.equal((await request(version, 'missing', post(event))).status, 404);
    assert.deepEqual(await (await list()).json(), entries);
  }
});

test('limits mock JSON by bytes and decodes a multibyte character across chunks', async () => {
  const chunked = (text: string) => {
    const bytes = new TextEncoder().encode(text);
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(bytes.subarray(0, 2));
        controller.enqueue(bytes.subarray(2));
        controller.close();
      },
    });
    const init = { body, method: 'POST', duplex: 'half' };
    return readDemoBody(new Request(origin, init));
  };
  assert.equal(await chunked('"हिन्दी"'), 'हिन्दी');
  const tooLarge = await chunked(JSON.stringify('ह'.repeat(11500)));
  assert.ok(tooLarge instanceof Response && tooLarge.status === 413);
  const oversize = await readDemoBody(
    new Request(origin, post(event, { 'content-length': '33000' }))
  );
  assert.ok(oversize instanceof Response && oversize.status === 413);
  assert.equal(await chunked('{'), null);
});

const mcp = (version: Version, payload: unknown, headers: Record<string, string> = {}) =>
  request(
    version,
    'mcp',
    post(payload, {
      accept: 'application/json, text/event-stream',
      origin,
      host: 'docs.example.test',
      ...headers,
    })
  );
const rpc = (method: string, params: Record<string, unknown> = {}) => ({
  id: 'test-id',
  method,
  params,
  jsonrpc: '2.0',
});

test('supports MCP initialization, notifications, tools, resources and prompts in both versions', async () => {
  for (const version of versions) {
    const call = async (body: unknown) => {
      const res = await mcp(version, body);
      assert.equal(res.status, 200);
      return res.json();
    };
    const hello = await call(
      rpc('initialize', {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'check', version: '1' },
      })
    );
    assert.equal(hello.id, 'test-id');
    assert.equal(hello.result.protocolVersion, '2025-06-18');
    assert.ok(hello.result.serverInfo.version.startsWith(version.slice(1) + '.'));
    assert.equal(
      (await mcp(version, { jsonrpc: '2.0', method: 'notifications/initialized' })).status,
      202
    );
    assert.deepEqual((await call(rpc('ping'))).result, {});
    for (const method of demoMethods) {
      const value = await call(demoRequest(method, event.user_id));
      assert.equal(value.id, 2);
      assert.equal(value.error, undefined);
      if (method === 'tools/call') {
        assert.equal(value.result.structuredContent.id, event.user_id);
        assert.deepEqual(JSON.parse(value.result.content[0].text), value.result.structuredContent);
      }
      if (method === 'tools/list') {
        const tool = value.result.tools[0];
        assert.equal(tool.name, 'getUser');
        assert.deepEqual(tool.inputSchema.required, ['user_id']);
        assert.doesNotMatch(JSON.stringify(tool.outputSchema), /\$ref/);
      }
      if (method === 'resources/read')
        assert.equal(JSON.parse(value.result.contents[0].text)[0].id, event.user_id);
      if (method === 'resources/list')
        assert.equal(value.result.resources[0].uri, 'workspace://users');
      if (method === 'prompts/get')
        assert.match(value.result.messages[0].content.text, /Olivia Martin/);
      if (method === 'prompts/list')
        assert.equal(value.result.prompts[0].name, 'summarize-profile');
    }
    assert.equal((await call(demoRequest('tools/call', 'missing'))).result.isError, true);
    assert.equal((await call(rpc('tools/call'))).error.code, -32602);
    assert.equal((await call(rpc('unknown'))).error.code, -32601);
    assert.equal(
      (await call(rpc('resources/read', { uri: 'workspace://unknown' }))).error.code,
      -32002
    );
  }
});

test('restricts MCP to valid JSON-RPC and never runs the demo client against imported hosts', async () => {
  const ping = rpc('ping');
  assert.equal((await request('v1', 'mcp')).status, 405);
  assert.equal((await mcp('v1', ping, { origin: 'https://other.example.test' })).status, 403);
  assert.equal((await mcp('v1', ping, { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await mcp('v1', ping, { accept: 'application/json' })).status, 406);
  assert.equal((await mcp('v1', ping, { 'mcp-protocol-version': 'unsupported' })).status, 400);
  assert.equal((await mcp('v1', [ping])).status, 400);
  assert.equal((await mcp('v1', { ...ping, id: null })).status, 400);
  for (const path of [
    'https://other.example.test/mcp',
    '/sandbox/v1/other',
    '/sandbox/v1/mcp?x=1',
  ]) {
    await assert.rejects(
      runMcpDemo(path, demoRequest('tools/list', ''), new AbortController().signal),
      /disabled/
    );
  }
});

test('keeps WebSocket examples scoped, rejects invalid URLs and treats frames as data', async () => {
  assert.equal(sameOrigin(origin, 'docs.example.test'), true);
  assert.equal(sameOrigin(undefined, 'docs.example.test'), true);
  for (const external of [
    'null',
    'https://other.example.test',
    'https://docs.example.test:3000',
    'https://docs.example.test/path',
  ])
    assert.equal(sameOrigin(external, 'docs.example.test'), false);
  assert.equal(socketUrl('/events', origin), 'wss://docs.example.test/events');
  assert.equal(socketUrl('/events', 'http://localhost:3100'), 'ws://localhost:3100/events');
  assert.equal(socketUrl('wss://demo.example.test/events'), 'wss://demo.example.test/events');
  for (const url of [
    '//example.com',
    'javascript:foo',
    'ws:relative',
    'wss:///host',
    'wss://user:pw@host',
    '/events#x',
    'https://host',
    '/\\host',
    '/sp ace',
    '/..//host',
  ])
    assert.equal(socketUrl(url), undefined, url);
  const channels = readChannels([
    {},
    { name: 'invalid', url: 'https://bad.test' },
    {
      name: 'activity',
      url: '/events',
      messages: [{}, { title: 'Subscribe', example: { type: 'subscribe' } }],
      incoming: event,
    },
  ]);
  assert.equal(channels.length, 1);
  assert.equal(channels[0].messages.length, 1);
  assert.deepEqual(JSON.parse(channels[0].messages[0].json), { type: 'subscribe' });
  assert.deepEqual(JSON.parse(channels[0].incoming ?? ''), event);
  assert.equal((await request('v1', 'socket')).status, 426);
});

test('shows human-readable MCP results and preserves the raw JSON-RPC envelope', () => {
  const contents = [{ mimeType: 'application/json', text: JSON.stringify([event]) }];
  const reply = { jsonrpc: '2.0', id: 1, result: { contents } };
  const original = JSON.stringify(reply);
  assert.deepEqual(mcpResult(reply), [event]);
  assert.equal(JSON.stringify(reply), original);
  contents[0].text = '{';
  assert.equal(mcpResult(reply), reply.result);
  assert.deepEqual(mcpResult({ result: { structuredContent: event } }), event);
  assert.deepEqual(mcpResult({ error: { message: 'Invalid' } }), { message: 'Invalid' });
});
