import { list, object, str, type Node } from '@/lib/openapi/values';
import { canSend } from '@/lib/playground-policy';

export const demoMethods = [
  'tools/call',
  'resources/read',
  'prompts/get',
  'tools/list',
  'resources/list',
  'prompts/list',
] as const;
type DemoMethod = (typeof demoMethods)[number];

export const demoRequest = (method: DemoMethod, userId: string) => {
  const args = { user_id: userId };
  const params =
    method === 'tools/call'
      ? { name: 'getUser', arguments: args }
      : method === 'prompts/get'
        ? { name: 'summarize-profile', arguments: args }
        : method === 'resources/read'
          ? { uri: 'workspace://users' }
          : {};
  return { jsonrpc: '2.0', id: 2, method, params };
};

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

// Interactive MCP is deliberately confined to the built-in same-origin demo.
// A published x-mcp URL is documentation, never a request destination.
export const runMcpDemo = async (
  path: string,
  request: ReturnType<typeof demoRequest>,
  signal: AbortSignal
) => {
  const protocol = '2025-06-18';
  if (!canSend('POST') || !/^\/sandbox\/v[12]\/mcp$/.test(path))
    throw Error('Live requests are disabled on this site.');
  const post = async (message: object) => {
    const response = await fetch(path, {
      method: 'POST',
      redirect: 'error',
      credentials: 'omit',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': protocol,
      },
      body: JSON.stringify(message),
    });
    if (!response.ok) throw Error('The MCP server did not accept the request.');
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
  const hello = object(await init.json());
  if (object(hello.result).protocolVersion !== protocol)
    throw Error('Unable to initialize the MCP server.');
  await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
  const start = performance.now();
  const response = await post(request);
  const value = object(await response.json());
  const result = object(value.result);
  const message = str(object(value.error).message);
  return {
    raw: JSON.stringify(value, null, 2),
    result: JSON.stringify(mcpResult(value), null, 2),
    elapsed: Math.round(performance.now() - start),
    failed: !!message || !!result.isError,
  };
};
