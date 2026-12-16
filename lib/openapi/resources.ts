import { resourceDetails } from './resource-pages';
import { readChannels } from './channels';
import type { Mcp, McpEntry, ResourceEntry, Sdk } from '@/Types/resources.types';
import type { Catalog } from '@/Types/openapi.types';
import { english, type Translate } from '@/lib/languages';
import { docLink, docUrl } from './links';
import { object, list, str, type Node } from './values';

const readSdks = (value: unknown, base?: string): Sdk[] => {
  const array = Array.isArray(value);
  return Object.entries(array ? value : object(value)).flatMap(([sourceKey, raw]) => {
    const item: Node = array ? object(raw) : { language: sourceKey, ...object(raw) };
    const name = str(item.name) || str(item.package) || str(item.language);
    if (!name) return [];
    return [
      {
        name,
        sourceKey,
        language: str(item.language),
        operationId: str(item.operationId) || undefined,
        version: str(item.version),
        packageName: str(item.package),
        description: str(item.description),
        install: str(item.install),
        usage: str(item.usage),
        docs: docUrl(item.documentation ?? item.docs ?? item.url, base),
        repository: docUrl(item.repository, base),
      },
    ];
  });
};

const json = (value: unknown) => (value === undefined ? undefined : JSON.stringify(value, null, 2));
const mcpEntries = (value: unknown): McpEntry[] =>
  list(value).flatMap((raw, sourceIndex) => {
    const item = object(raw);
    const name = str(item.name);
    if (!name || object(item.docs).hide === true) return [];
    return [
      {
        name,
        sourceIndex,
        title: str(item.title),
        description: str(item.description),
        uri: str(item.uri),
        mimeType: str(item.mimeType),
        tags: list(item.tags).map(str).filter(Boolean),
        input: json(item.inputSchema),
        output: json(item.outputSchema),
        security: json(item.security),
        arguments: list(item.arguments)
          .map(object)
          .filter((arg) => str(arg.name))
          .map((arg) => ({
            name: str(arg.name),
            title: str(arg.title),
            example: str(arg.example),
            description: str(arg.description),
            required: Boolean(arg.required),
          })),
      },
    ];
  });

const readMcp = (raw: unknown, base?: string): Mcp | undefined => {
  const item = object(raw);
  if (object(item.docs).hide === true) return;
  const servers = list(item.servers)
    .map(object)
    .flatMap((server) => {
      const url = str(server.url);
      if (!docUrl(url)) return [];
      return [{ url, description: str(server.description) }];
    });
  const tools = mcpEntries(item.tools);
  const resources = mcpEntries(item.resources);
  const prompts = mcpEntries(item.prompts);
  const capabilities = Object.keys(object(item.capabilities));
  const protocol = str(item.protocolVersion);
  const docs = docLink(item.externalDocs, base);
  if (
    !protocol &&
    !servers.length &&
    !tools.length &&
    !resources.length &&
    !prompts.length &&
    !docs &&
    !capabilities.length
  )
    return;
  return {
    protocol,
    servers,
    capabilities,
    tools,
    resources,
    prompts,
    docs,
    title: str(item.title),
    description: str(item.description),
  };
};

// Read the unexpanded document. A tool's schema can reference itself, and
// authors need the original JSON Pointer when copying a schema into a client.
export const readResources = (document: Node, catalog: Catalog, prefix = '') => {
  const base = docUrl(document.$self);
  const sdks = readSdks(document['x-sdks'], base);
  const mcp = readMcp(document['x-mcp'], base);
  const channels = readChannels(document['x-websockets'], document);
  const pages: ResourceEntry[] = [
    {
      kind: 'specification',
      title: 'OpenAPI explorer',
      description: 'See how your OpenAPI specification turns into interactive documentation.',
      url: prefix + '/specification',
      icon: 'FileJson',
    },
  ];
  if (channels.length)
    pages.push({
      kind: 'websockets',
      title: 'WebSocket reference',
      description: 'Connect to a channel, send JSON messages and inspect incoming events.',
      url: prefix + '/websockets',
      icon: 'Radio',
    });
  if (mcp)
    pages.push({
      kind: 'mcp',
      title: 'MCP reference',
      description: 'Explore Model Context Protocol servers, tools, resources and prompts.',
      url: prefix + '/mcp',
      icon: 'Workflow',
    });
  if (sdks.length || catalog.operations.some((op) => op.samples.length))
    pages.push({
      kind: 'sdks',
      title: 'SDK reference',
      description: 'Set up a client and copy examples for individual endpoints.',
      url: prefix + '/sdks',
      icon: 'CodeXml',
    });
  const details = resourceDetails(sdks, mcp, channels, catalog.operations, prefix);
  return { sdks, mcp, channels, pages, details };
};

export type Resources = ReturnType<typeof readResources>;

export const resourceMenu = (pages: ResourceEntry[], t: Translate = english) =>
  pages.map((page) => ({
    ...page,
    title: t(page.title),
    description: t(page.description),
  }));

export const resourceTerms = (
  document: Node,
  { pages, sdks, mcp, channels }: Resources,
  catalog: Catalog
) => {
  const components = object(document.components);
  return pages.map(({ kind, url }) => {
    if (kind === 'websockets')
      return [
        url,
        [
          'WebSockets',
          ...channels.flatMap((channel) => [
            channel.title,
            channel.name,
            channel.description,
            ...channel.messages.map((item) => item.title),
          ]),
        ].join(' '),
      ];
    if (kind === 'sdks')
      return [
        url,
        [
          'SDKs',
          ...sdks.map((sdk) =>
            [sdk.name, sdk.description, sdk.language, sdk.packageName].join(' ')
          ),
          ...catalog.operations.flatMap((op) =>
            op.samples.map((s) => [op.title, s.label, s.language].join(' '))
          ),
        ].join(' '),
      ];
    if (kind === 'mcp' && mcp)
      return [
        url,
        [
          mcp.title,
          mcp.description,
          mcp.protocol,
          ...[...mcp.tools, ...mcp.prompts, ...mcp.resources].flatMap((item) => [
            item.title,
            item.name,
            item.description,
          ]),
        ].join(' '),
      ];
    return [
      url,
      [
        catalog.specVersion,
        ...Object.keys(document),
        ...Object.keys(object(document.webhooks)),
        ...Object.keys(object(document.definitions)),
        ...Object.entries(components).flatMap(([section, items]) => [
          section,
          ...Object.keys(object(items)),
        ]),
      ].join(' '),
    ];
  });
};
