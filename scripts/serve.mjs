// Self-hosted Next.js and the example WebSocket share a port. Hosted route
// handlers use their platform's upgrade API instead (see lib/demo/upgrade.ts).
import { createServer } from 'node:http';
import { parseArgs } from 'node:util';
import { WebSocketServer } from 'ws';
import { documentation } from '../grantha.config.ts';
import { selectSpec } from '../lib/openapi/location.mjs';
import { sameOrigin, serveEvents, socketLimit } from '../lib/demo/socket.mjs';

const { values } = parseArgs({
  options: {
    dev: { type: 'boolean' },
    port: { type: 'string', short: 'p' },
    hostname: { type: 'string', short: 'H' },
    webpack: { type: 'boolean' },
    turbopack: { type: 'boolean' },
    turbo: { type: 'boolean' },
  },
});
const dev = !!values.dev;
process.env.NODE_ENV = dev ? 'development' : 'production';
const { default: next } = await import('next');
const hostname = values.hostname || (dev ? '127.0.0.1' : '0.0.0.0');
const configured = values.port ?? process.env.PORT;
let port = Number(configured ?? '3000');
if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('Use a port from 0 to 65535.');

// Let Next own its HMR upgrades, and route only the two demo sockets to ws.
// A second listener on the public server could consume the same upgrade twice.
const nextServer = createServer();
const sockets = new WebSocketServer({
  noServer: true,
  maxPayload: socketLimit,
  perMessageDeflate: false,
});
const server = createServer();
const ready = Promise.withResolvers();
server.on('request', async (req, res) => {
  const { handle } = await ready.promise;
  try {
    await handle(req, res);
  } catch (error) {
    console.error('Next.js request failed', error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
});
server.on('upgrade', async (req, socket, head) => {
  const { demo } = await ready.promise;
  const match = /^\/sandbox\/(v1|v2)\/socket\/?$/.exec(req.url?.split('?')[0] ?? '');
  if (!match) {
    if (!dev || !nextServer.emit('upgrade', req, socket, head)) socket.destroy();
    return;
  }
  if (!demo || !sameOrigin(req.headers.origin, req.headers.host) || sockets.clients.size >= 256) {
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    return;
  }
  sockets.handleUpgrade(req, socket, head, (client) => serveEvents(client, match[1]));
});
await new Promise((resolve, reject) => {
  const onError = (error) => {
    if (error.code === 'EADDRINUSE' && dev && !configured && port < 3010)
      return server.listen(++port, hostname);
    reject(error);
  };
  server.on('error', onError);
  server.once('listening', () => {
    server.off('error', onError);
    resolve();
  });
  server.listen(port, hostname);
});
// Port 0 asks the OS for a free port, useful for independent preview builds.
port = server.address().port;
process.env.PORT = String(port);
const app = next({
  dev,
  hostname,
  port,
  httpServer: nextServer,
  turbopack: dev && !values.webpack,
});
await app.prepare();
const { demo } = selectSpec(documentation.versions);
const handle = app.getRequestHandler();
ready.resolve({ demo, handle });
const display = hostname.includes(':') ? '[' + hostname + ']' : hostname;
console.log('Grantha ready at http://' + display + ':' + port);
const stop = async () => {
  server.close();
  for (const client of sockets.clients) client.terminate();
  sockets.close();
  await app.close();
  process.exit(0);
};
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
