import { createServer } from 'node:http';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { send, maxResponseBytes } from '@/api/services/send';

test('measures decoded bytes, separates header and body time, caps reads, and refuses redirects', async (t) => {
  const server = createServer((request, response) => {
    if (request.url === '/redirect') {
      response.writeHead(302, { location: '/payload' });
      response.end();
    } else if (request.url === '/binary') {
      response.writeHead(200, { 'Content-Type': 'application/octet-stream' });
      response.end(Buffer.from([0, 255, 123, 250]));
    } else if (request.url === '/large') {
      response.end('x'.repeat(maxResponseBytes + 2));
    } else {
      response.writeHead(200, { 'Content-Type': 'text/plain' });
      response.flushHeaders();
      setTimeout(() => response.end('café'), 20);
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = 'http://127.0.0.1:' + address.port;
  const request = (path: string) =>
    send({ url: base + path, method: 'GET', headers: {} }, AbortSignal.timeout(5000));
  const result = await request('/payload');
  assert.equal(result.status, 200);
  assert.equal(result.text, 'café');
  assert.equal(result.bytes, 5);
  assert.equal(result.headers['content-type'], 'text/plain');
  assert.ok(result.duration >= result.headersTime && result.headersTime > 0);
  assert.equal(result.truncated, false);
  const file = await request('/binary');
  assert.equal(file.text, '');
  assert.ok(file.binary);
  assert.deepEqual([...new Uint8Array(await file.binary.arrayBuffer())], [0, 255, 123, 250]);
  const large = await request('/large');
  assert.equal(large.truncated, true);
  assert.equal(large.bytes, maxResponseBytes);
  assert.equal(large.text.length, maxResponseBytes);
  await assert.rejects(request('/redirect'));
});
