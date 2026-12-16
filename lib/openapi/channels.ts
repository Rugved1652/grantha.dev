import type { SocketChannel } from '@/Types/resources.types';
import { list, object, str, type Node } from './values';
import { jsonContract } from './schema';

// x-websockets is an optional Grantha extension. Reject credentials,
// non-WebSocket protocols and network-path references before rendering.
export const socketUrl = (input: string, origin = '') => {
  if (!input || input.includes('\\') || /\s/u.test(input) || input.startsWith('//')) return;
  try {
    const local = input.startsWith('/');
    if (!local && !/^wss?:\/\/[^/]/i.test(input)) return;
    const url = new URL(input, origin || 'https://grantha.invalid');
    if (url.username || url.password || url.hash || input.includes('#')) return;
    if (!local) return url.href;
    if (url.pathname.startsWith('//')) return;
    if (!origin) return url.pathname + url.search;
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    return url.href;
  } catch {
    return;
  }
};

export const readChannels = (input: unknown, document: Node = {}): SocketChannel[] =>
  list(input).flatMap((entry, index) => {
    const channel = object(entry);
    const name = str(channel.name);
    const url = socketUrl(str(channel.url));
    if (!url || !name) return [];
    const messages = list(channel.messages).flatMap((raw, sourceIndex) => {
      const item = object(raw);
      const title = str(item.title);
      if (!title) return [];
      const { json, schema } = jsonContract(item.schema, item.example, document, true);
      if (!json) return [];
      return [{ sourceIndex, title, description: str(item.description), json, schema }];
    });
    const incoming = jsonContract(channel.incomingSchema, channel.incoming, document, false);
    return [
      {
        index,
        name,
        url,
        title: str(channel.title) || name,
        description: str(channel.description),
        messages,
        incoming: incoming.json,
        incomingSchema: incoming.schema,
      },
    ];
  });
