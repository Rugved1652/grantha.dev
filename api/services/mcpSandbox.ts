import { site } from '@/grantha.config';
import { docUrl } from '@/lib/openapi/links';
import type { mcpRequest } from '@/lib/openapi/mcp';
import { list, object, str, type Node } from '@/lib/openapi/values';
import { canSend } from '@/lib/playground-policy';
import { maxResponseBytes } from './send';

// The wire envelope is useful when integrating a client. Show the data
// separately so text-encoded resources and structured tools are readable.
export const mcpResult = (value: Node): unknown => {
  const result = object(value.result);
  if (value.error) return value.error;
  if (result.structuredContent !== undefined) return result.structuredContent;
  if (result.isError) return result.content ?? result;
  const contents = list(result.contents);
  const item = object(contents[0]);
  if (
    contents.length === 1 &&
    item.mimeType === 'application/json' &&
    typeof item.text === 'string'
  ) {
    try {
      return JSON.parse(item.text);
    } catch {
      return result;
    }
  }
  return result;
};

export interface McpServer {
  url: string;
  demo: boolean;
}

// A document can describe a destination. Only the site owner can opt it in.
// Match a complete, normalized URL rather than a hostname or path prefix.
export const mcpAllowed = (
  { url, demo }: McpServer,
  allowed: readonly string[] = site.mcpPlaygroundServers
) => {
  if (demo) return /^\/sandbox\/v[12]\/mcp$/.test(url);
  return (
    !url.includes('#') &&
    docUrl(url) === url &&
    (url.startsWith('/') || url.startsWith('https://')) &&
    allowed.some((item) => docUrl(item) === url)
  );
};

// Some servers keep an event stream open after returning the requested
// reply. Stop at the matching JSON-RPC id, ignoring progress notifications.
export const readMcpReply = async (response: Response, id: number): Promise<Node> => {
  const reader = response.body?.getReader();
  if (!reader) throw Error('Empty MCP response.');
  const streaming =
    response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ===
    'text/event-stream';
  const decoder = new TextDecoder();
  let size = 0;
  let buffer = '';
  const match = (value: Node) =>
    value.jsonrpc === '2.0' && value.id === id && ('result' in value || 'error' in value);
  try {
    while (true) {
      const { done, value } = await reader.read();
      size += value?.byteLength ?? 0;
      if (size > maxResponseBytes) throw Error('MCP response too large.');
      buffer += decoder.decode(value, { stream: !done });
      if (streaming) {
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = done ? '' : (events.pop() ?? '');
        for (const event of events) {
          const data = event
            .split(/\r?\n/)
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trimStart())
            .join('\n');
          if (!data) continue;
          const parsed = object(JSON.parse(data));
          if (match(parsed)) return parsed;
        }
      }
      if (done) break;
    }
    if (!streaming) {
      const parsed = object(JSON.parse(buffer));
      if (match(parsed)) return parsed;
    }
    throw Error('Missing MCP response.');
  } finally {
    await reader.cancel().catch(() => {});
  }
};

export const runMcpRequest = async (
  server: McpServer,
  protocol: string,
  request: ReturnType<typeof mcpRequest>,
  signal: AbortSignal
) => {
  if (!canSend('POST') || !mcpAllowed(server) || !/^\d{4}-\d\d-\d\d$/.test(protocol))
    throw Error('Live requests are disabled on this site.');
  let session: string | null = null;
  const post = async (message: object) => {
    const response = await fetch(server.url, {
      method: 'POST',
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': protocol,
        ...(session && { 'Mcp-Session-Id': session }),
      },
      body: JSON.stringify(message),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw Error('The MCP server did not accept the request.');
    }
    return response;
  };
  const init = await post({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: protocol,
      capabilities: {},
      clientInfo: { name: 'grantha-playground', version: '1.0.0' },
    },
  });
  const hello = await readMcpReply(init, 1);
  if (object(hello.result).protocolVersion !== protocol)
    throw Error('Unable to initialize the MCP server.');
  session = init.headers.get('mcp-session-id');
  const notification = await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
  await notification.body?.cancel();
  const start = performance.now();
  const response = await post(request);
  const value = await readMcpReply(response, request.id);
  const result = object(value.result);
  return {
    raw: JSON.stringify(value, null, 2),
    uri: request.method === 'resources/read' ? str(object(list(result.contents)[0]).uri) : '',
    result: JSON.stringify(mcpResult(value), null, 2),
    elapsed: Math.round(performance.now() - start),
    failed: !!value.error || !!result.isError,
  };
};
