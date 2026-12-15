import { interestSchema } from '@/utils/validations/interestSchema';
import type { Inbox } from './database';
import { saveRequest, windowSeconds } from './requests';

const maxBytes = 12 * 1024;
const reply = (status: number) =>
  Response.json(
    { ok: status === 200 },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...(status === 429 ? { 'Retry-After': String(windowSeconds) } : {}),
      },
    }
  );

const sameOrigin = (request: Request) => {
  const origin = request.headers.get('origin');
  const source = request.headers.get('sec-fetch-site');
  if (!origin || (source && source !== 'same-origin')) return false;
  const url = new URL(request.url);
  const host = request.headers.get('host') || url.host;
  // Next can use an internal HTTP URL when HTTPS is terminated upstream.
  return origin === 'https://' + host || (url.protocol === 'http:' && origin === 'http://' + host);
};

const readBody = async (request: Request): Promise<unknown> => {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return undefined;
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
};

export const receiveRequest = async (request: Request, getInbox: () => Promise<Inbox>) => {
  if (!sameOrigin(request)) return reply(403);
  if (
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json'
  )
    return reply(415);
  if (Number(request.headers.get('content-length')) > maxBytes) return reply(413);
  const body = await readBody(request);
  if (body === undefined) return reply(413);
  const input = interestSchema.safeParse(body);
  if (!input.success) return reply(400);
  try {
    const accepted = await saveRequest(await getInbox(), input.data);
    return reply(accepted ? 200 : 429);
  } catch {
    // Drivers can include SQL parameters and credentials in error details.
    console.error('Grantha inbox unavailable. Check the database settings and schema.');
    return reply(503);
  }
};
