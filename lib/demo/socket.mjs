// This demo keeps state inside one connection. There is no user data store,
// broadcast channel, external destination or background job.
export const socketLimit = 8192;

export const sameOrigin = (origin, host) => {
  if (origin == null) return true; // Native clients do not have a browser origin.
  try {
    const url = new URL(origin);
    return ['http:', 'https:'].includes(url.protocol) && url.host === host && url.origin === origin;
  } catch {
    return false;
  }
};

/** @param {import('ws').WebSocket} socket */
export function serveEvents(socket, version) {
  let sequence = 0;
  let subscribed = false;
  const send = (message) => {
    if (socket.readyState === socket.OPEN)
      socket.send(JSON.stringify({ ...message, sequence: ++sequence, version }));
  };
  const idle = setTimeout(() => socket.close(1000, 'Idle connection'), 90_000);
  const cleanup = () => clearTimeout(idle);
  socket.once('error', cleanup);
  socket.once('close', cleanup);
  socket.on('message', (raw, binary) => {
    idle.refresh();
    if (binary) return socket.close(1003, 'Text only');
    if (socket.bufferedAmount > 65536 || sequence > 250)
      return socket.close(1008, 'Reconnect to continue');
    let frame;
    try {
      frame = JSON.parse(raw.toString());
    } catch {
      return send({ type: 'error', message: 'Send a JSON object.' });
    }
    switch (frame?.type) {
      case 'ping':
        return send({ type: 'pong' });
      case 'subscribe':
        if (frame.topic !== 'user.created') break;
        subscribed = true;
        send({ type: 'subscribed', topic: frame.topic });
        return send({
          type: 'user.created',
          user_id: 'usr_01HQ8X',
          created_at: new Date().toISOString(),
        });
      case 'unsubscribe':
        subscribed = false;
        return send({ type: 'unsubscribed', topic: 'user.created' });
      case 'publish':
        if (!subscribed)
          return send({ type: 'error', message: 'Subscribe to user.created first.' });
        return send({
          type: 'user.created',
          user_id: 'usr_02JP4Y',
          created_at: new Date().toISOString(),
        });
    }
    send({ type: 'error', message: 'Use subscribe, publish, unsubscribe or ping.' });
  });
  send({ type: 'ready', topic: 'user.created' });
}
