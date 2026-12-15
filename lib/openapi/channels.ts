import type { SocketChannel } from '@/Types/resources.types';
import { list, object, str } from './values';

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

export const readChannels = (input: unknown): SocketChannel[] =>
  list(input).flatMap((entry, index) => {
    const channel = object(entry);
    const name = str(channel.name);
    const url = socketUrl(str(channel.url));
    if (!url || !name) return [];
    const messages = list(channel.messages).flatMap((raw) => {
      const item = object(raw);
      const title = str(item.title);
      if (!title || item.example === undefined) return [];
      return [{ title, json: JSON.stringify(item.example, null, 2) }];
    });
    return [
      {
        index,
        name,
        url,
        title: str(channel.title) || name,
        description: str(channel.description),
        messages,
        incoming: JSON.stringify(channel.incoming, null, 2),
      },
    ];
  });
