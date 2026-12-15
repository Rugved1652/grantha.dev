import { users } from './data';
import { readDemoBody } from './payload';
import { sameOrigin } from './socket.mjs';
import { readSpec } from '@/lib/openapi/catalog';
import { list, object, str, type Node } from '@/lib/openapi/values';

const protocol = '2025-06-18';
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store, no-transform' } });
const reject = (id: unknown, code: number, message: string, status = 200) =>
  json({ jsonrpc: '2.0', id, error: { code, message } }, status);

// Share the published tool contracts with the mock. The MCP transport expects
// JSON Schemas with local definitions, independent of OpenAPI's components.
const definitions = async (version: string) => {
  const file = version === 'v2' ? 'examples/grantha-v2.yaml' : 'examples/grantha.yaml';
  const { document } = await readSpec(file, 'en', []);
  const mcp = object(document['x-mcp']);
  const { name, title, description, inputSchema } = object(list(mcp.tools)[0]);
  const schemas = object(object(document.components).schemas);
  const user = object(schemas.User);
  const outputSchema = {
    ...user,
    properties: { ...object(user.properties), status: schemas.Status },
  };
  return {
    tools: [{ name, title, description, inputSchema, outputSchema }],
    resources: mcp.resources,
    prompts: mcp.prompts,
    capabilities: mcp.capabilities,
  };
};

const userFrom = (params: Node) => {
  const id = str(object(params.arguments).user_id);
  return users.find((user) => user.id === id);
};

// Stateless Streamable HTTP. A client initializes, sends notifications and
// requests JSON responses. No session store, subscriptions or external model.
export const handleMcp = async (request: Request, version: string) => {
  if (!sameOrigin(request.headers.get('origin'), request.headers.get('host')))
    return new Response(null, { status: 403 });
  if (request.method !== 'POST')
    return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  const accept = request.headers.get('accept')?.toLowerCase() ?? '';
  if (!accept.includes('application/json') || !accept.includes('text/event-stream'))
    return reject(null, -32600, 'Accept application/json and text/event-stream.', 406);
  if (
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json'
  )
    return reject(null, -32600, 'Use application/json.', 415);
  const requested = request.headers.get('mcp-protocol-version');
  if (requested && requested !== protocol)
    return reject(null, -32600, 'Unsupported MCP protocol version.', 400);
  const input = await readDemoBody(request);
  if (input instanceof Response) return input;
  if (input === null) return reject(null, -32700, 'Invalid JSON.', 400);
  const { id, method, params, jsonrpc } = object(input);
  if (
    jsonrpc !== '2.0' ||
    typeof method !== 'string' ||
    (id !== undefined && typeof id !== 'string' && !Number.isSafeInteger(id))
  )
    return reject(null, -32600, 'Invalid JSON-RPC request.', 400);
  if (id === undefined) return new Response(null, { status: 202 });
  const reply = (result: unknown) => json({ jsonrpc: '2.0', id, result });
  const invalid = () => reject(id, -32602, 'Check the method arguments.');
  const args = object(params);
  switch (method) {
    case 'initialize':
      return reply({
        protocolVersion: protocol,
        capabilities: (await definitions(version)).capabilities,
        serverInfo: {
          name: 'grantha-workspace',
          version: version === 'v2' ? '2.0.0-beta' : '1.0.0',
        },
      });
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: (await definitions(version)).tools });
    case 'tools/call': {
      if (args.name !== 'getUser' || typeof object(args.arguments).user_id !== 'string')
        return invalid();
      const user = userFrom(args);
      if (!user)
        return reply({ isError: true, content: [{ type: 'text', text: 'User not found.' }] });
      return reply({
        content: [{ type: 'text', text: JSON.stringify(user) }],
        structuredContent: user,
      });
    }
    case 'resources/list':
      return reply({ resources: (await definitions(version)).resources });
    case 'resources/templates/list':
      return reply({ resourceTemplates: [] });
    case 'resources/read':
      if (args.uri !== 'workspace://users') return reject(id, -32002, 'Unknown resource.');
      return reply({
        contents: [{ uri: args.uri, mimeType: 'application/json', text: JSON.stringify(users) }],
      });
    case 'prompts/list':
      return reply({ prompts: (await definitions(version)).prompts });
    case 'prompts/get': {
      const user = userFrom(args);
      if (args.name !== 'summarize-profile' || !user) return invalid();
      return reply({
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: 'Summarize this workspace profile in one sentence. ' + JSON.stringify(user),
            },
          },
        ],
      });
    }
    default:
      return reject(id, -32601, 'Unknown MCP method.');
  }
};
