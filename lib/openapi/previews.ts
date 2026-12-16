import type { Catalog, IncomingOperation, Media, Operation } from '@/Types/openapi.types';
import type { CodeSample, Mcp, McpEntry, Sdk, SocketChannel } from '@/Types/resources.types';
import type { Resources } from './resources';
import { atPointer, localRefs, pointer, pointerKeys, previewHash } from './explorer';
import { list, object, str, type Node } from './values';

type Route = Pick<Operation, 'method' | 'path' | 'title' | 'url'>;

// The source JSON is already in the explorer. Keep just the resolved details needed
// to preview the selected operation, without serializing a schema tree per route.
const example = (content: Media[]) => {
  const item = content[0];
  if (!item) return;
  return { mime: item.mime, example: item.example.length <= 8192 ? item.example : undefined };
};
const operation = (op: Operation | IncomingOperation) => ({
  method: op.method,
  title: op.title,
  description: op.description,
  path: 'path' in op ? op.path : op.pattern || op.name,
  parameters:
    'parameters' in op
      ? op.parameters.map(({ name, type, location, required }) => ({
          name,
          type,
          location,
          required,
        }))
      : [],
  security: 'auth' in op ? [...new Set(op.auth.flat().map(({ id }) => id))] : [],
  body: op.body && { required: op.body.required, media: example(op.body.content) },
  responses: op.responses.map(({ status, description, content }) => ({
    status,
    description,
    media: example(content),
  })),
});

export type PreviewItem = {
  // Two paths can reuse the same definition. The id selects the route and
  // source points to the original JSON when it lives under a local $ref.
  id: string;
  source?: string;
  label: string;
  href?: string;
} & (
  | { kind: 'api' | 'webhooks'; operation: ReturnType<typeof operation> }
  | { kind: 'mcp'; section: 'tools' | 'resources' | 'prompts'; entry: McpEntry; endpoint?: Route }
  | {
      kind: 'mcp';
      section: 'server';
      groups: { field: string; members: { label: string; id: string }[] }[];
      server: Pick<Mcp, 'servers' | 'capabilities' | 'protocol' | 'title' | 'description'>;
    }
  | { kind: 'websockets'; channel: SocketChannel }
  | { kind: 'sdks'; sdk: Sdk }
  | { kind: 'sdks'; sample: CodeSample; endpoint: Route }
  | { kind: 'auth' | 'schemas'; routes: Route[] }
  | { kind: 'overview'; section: 'info' | 'tags' | 'servers'; routes: Route[] }
);

// A Path Item and its callback can both be local references. Only walk
// the requested keys so literal $ref strings in examples stay untouched.
const sourcePath = (doc: Node, keys: string[]) => {
  let path: string[] = [];
  for (const key of keys) {
    path.push(key);
    let ref = str(object(atPointer(doc, path)).$ref);
    const seen = new Set<string>();
    while (ref.startsWith('#/') && !seen.has(ref)) {
      seen.add(ref);
      const next = pointerKeys(ref);
      if (!next.length || !atPointer(doc, next)) break;
      path = next;
      ref = str(object(atPointer(doc, path)).$ref);
    }
  }
  return path;
};

// OpenAPI 3.2 also allows case-sensitive additionalOperations.
export const operationLocation = (doc: Node, keys: string[], method: string) => {
  const path = sourcePath(doc, keys);
  const node = object(atPointer(doc, path));
  const suffix = Object.hasOwn(object(node.additionalOperations), method)
    ? ['additionalOperations', method]
    : [method.toLowerCase()];
  const id = pointer(...keys, ...suffix);
  const source = pointer(...path, ...suffix);
  return id === source ? { id } : { id, source };
};

export const specPreviews = (
  doc: Node,
  catalog: Catalog,
  resources: Resources,
  reference?: string
): PreviewItem[] => {
  // Comparison documents have no published endpoints. Follow related routes
  // inside their own preview instead of opening the live API's playground.
  const route = ({ method, path, title, url }: Operation): Route => ({
    method,
    path,
    title,
    url: reference ? url : previewHash(operationLocation(doc, ['paths', path], method).id),
  });
  const items: PreviewItem[] = [];
  const { operations } = catalog;
  const { mcp, channels, sdks, pages, details } = resources;
  const detailUrls = new Map(details.map((item) => [item.section + '/' + item.index, item.url]));
  const url = (kind: string) => pages.find((page) => page.kind === kind)?.url;
  const refs = new Map<string, Route[]>();
  const samples: PreviewItem[] = [];
  const incoming: PreviewItem[] = [];
  for (const [index, op] of operations.entries()) {
    const location = operationLocation(doc, ['paths', op.path], op.method);
    const path = pointerKeys(location.id);
    const source = pointerKeys(location.source ?? location.id);
    items.push({
      kind: 'api',
      ...location,
      label: op.title,
      href: op.url,
      operation: operation(op),
    });
    const node = object(atPointer(doc, source));
    for (const ref of localRefs(node, doc)) {
      const used = refs.get(ref) ?? [];
      used.push(route(op));
      refs.set(ref, used);
    }
    const key = node['x-codeSamples'] ? 'x-codeSamples' : 'x-code-samples';
    for (const sample of op.samples) {
      const keys = [key, String(sample.sourceIndex)];
      if (atPointer(node, keys) === undefined) continue;
      samples.push({
        kind: 'sdks',
        id: pointer(...path, ...keys),
        source: location.source && pointer(...source, ...keys),
        label: op.title + ' · ' + sample.label,
        sample,
        endpoint: route(op),
        href: detailUrls.get('samples/' + index),
      });
    }
    for (const callback of op.callbacks) {
      const keys = [...path, 'callbacks', callback.name, callback.pattern ?? ''];
      const target = operationLocation(doc, keys, callback.method);
      if (atPointer(doc, pointerKeys(target.source ?? target.id)) === undefined) continue;
      incoming.push({
        kind: 'webhooks',
        ...target,
        label: callback.name,
        href: op.url + '#callbacks',
        operation: operation(callback),
      });
    }
  }
  if (mcp) {
    const endpoints = new Map(
      operations.filter((op) => !op.mcpHidden).map((op) => [op.id, route(op)])
    );
    const groups = [];
    for (const section of ['tools', 'resources', 'prompts'] as const) {
      const members = [];
      for (const [index, entry] of mcp[section].entries()) {
        const id = pointer('x-mcp', section, String(entry.sourceIndex));
        members.push({ id, label: entry.title || entry.name });
        items.push({
          kind: 'mcp',
          section,
          entry,
          id,
          label: entry.title || entry.name,
          href: detailUrls.get(section + '/' + index),
          endpoint: section === 'tools' ? endpoints.get(entry.name) : undefined,
        });
      }
      if (members.length) groups.push({ field: section, members });
    }
    const { title, description, protocol, servers, capabilities } = mcp;
    items.push({
      kind: 'mcp',
      section: 'server',
      groups,
      server: { title, description, protocol, servers, capabilities },
      id: pointer('x-mcp'),
      label: title || 'MCP',
      href: url('mcp'),
    });
  }
  for (const [index, channel] of channels.entries()) {
    items.push({
      kind: 'websockets',
      id: pointer('x-websockets', String(channel.index)),
      channel: {
        index: channel.index,
        title: channel.title,
        name: channel.name,
        url: channel.url,
        description: channel.description,
        messages: channel.messages.map(({ sourceIndex, title, description, json }) => ({
          sourceIndex,
          title,
          description,
          json,
        })),
        incoming: channel.incoming,
      },
      label: channel.title,
      href: detailUrls.get('channels/' + index),
    });
  }
  for (const hook of catalog.webhooks) {
    items.push({
      kind: 'webhooks',
      ...operationLocation(doc, ['webhooks', hook.name], hook.method),
      label: hook.name,
      href: reference + '#webhooks',
      operation: operation(hook),
    });
  }
  items.push(...incoming);
  sdks.forEach((sdk, index) => {
    items.push({
      kind: 'sdks',
      sdk,
      id: pointer('x-sdks', sdk.sourceKey),
      label: sdk.name,
      href: detailUrls.get('clients/' + index),
    });
  });
  items.push(...samples);
  const legacy = !!doc.swagger;
  const auth = legacy ? ['securityDefinitions'] : ['components', 'securitySchemes'];
  for (const name of Object.keys(object(atPointer(doc, auth)))) {
    const routes = operations
      .filter((op) => op.auth.some((option) => option.some((item) => item.id === name)))
      .map(route);
    items.push({
      kind: 'auth',
      id: pointer(...auth, name),
      label: name,
      routes,
      href: routes[0]?.url,
    });
  }
  const schemas = legacy ? ['definitions'] : ['components', 'schemas'];
  for (const name of Object.keys(object(atPointer(doc, schemas)))) {
    const id = pointer(...schemas, name);
    const routes = refs.get(id) ?? [];
    items.push({ kind: 'schemas', id, label: name, routes, href: routes[0]?.url });
  }
  items.push({
    kind: 'overview',
    section: 'info',
    id: '#/info',
    label: catalog.title,
    routes: operations.slice(0, 4).map(route),
    href: reference,
  });
  for (const section of ['tags', 'servers'] as const) {
    list(doc[section]).forEach((raw, index) => {
      const entry = object(raw);
      const name = str(entry.name) || str(entry.url);
      if (!name) return;
      const routes = operations
        .filter((op) =>
          section === 'tags' ? op.group === name : op.servers.some((s) => s.template === name)
        )
        .map(route);
      items.push({
        kind: 'overview',
        section,
        id: pointer(section, String(index)),
        label: name,
        routes,
        href: reference,
      });
    });
  }
  if (!reference) for (const item of items) delete item.href;
  return items;
};
