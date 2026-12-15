import { upgradeWebSocket } from '@vercel/functions';
import { sameOrigin, serveEvents, socketLimit } from './socket.mjs';

// The local Node server upgrades before the HTTP route is reached.
export const upgradeDemo = async (request: Request, version: string) => {
  if (!sameOrigin(request.headers.get('origin'), request.headers.get('host')))
    return new Response(null, { status: 403 });
  if (
    !process.env.VERCEL ||
    (!request.headers.has('sec-websocket-key') &&
      request.headers.get('upgrade')?.toLowerCase() !== 'websocket')
  )
    return new Response('A WebSocket connection is required.', {
      status: 426,
      headers: { Upgrade: 'websocket' },
    });
  try {
    return await upgradeWebSocket((socket) => serveEvents(socket, version), {
      maxPayload: socketLimit,
    });
  } catch {
    return new Response('WebSocket upgrades are unavailable on this host.', { status: 503 });
  }
};
