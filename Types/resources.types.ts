import type { Entry, DocLink, SchemaField } from './openapi.types';

export interface CodeSample {
  sourceIndex: number;
  language: string;
  label: string;
  source: string;
  link?: string;
}

export interface Sdk {
  sourceKey: string;
  operationId?: string;
  name: string;
  language: string;
  version: string;
  packageName: string;
  description: string;
  install: string;
  usage: string;
  docs?: string;
  repository?: string;
}

export interface Mcp {
  protocol: string;
  title: string;
  description: string;
  docs?: DocLink;
  servers: { url: string; description: string }[];
  capabilities: string[];
  tools: McpEntry[];
  resources: McpEntry[];
  prompts: McpEntry[];
}

export interface McpEntry {
  sourceIndex: number;
  name: string;
  title: string;
  description: string;
  tags: string[];
  uri: string;
  mimeType: string;
  arguments: {
    name: string;
    title: string;
    description: string;
    required: boolean;
    example: string;
  }[];
  input?: string;
  output?: string;
  security?: string;
}

export interface SocketChannel {
  index: number;
  name: string;
  title: string;
  description: string;
  url: string;
  messages: {
    sourceIndex: number;
    title: string;
    description: string;
    json: string;
    schema?: SchemaField;
  }[];
  incoming?: string;
  incomingSchema?: SchemaField;
}

export type ResourceKind = 'specification' | 'sdks' | 'mcp' | 'websockets';

export interface ResourceEntry extends Entry {
  kind: ResourceKind;
}

export type McpSection = 'tools' | 'resources' | 'prompts';
export type ResourceSection = 'clients' | 'samples' | 'channels' | McpSection;

export interface ResourceDetail extends ResourceEntry {
  section: ResourceSection;
  index: number;
  key: string;
  segments: string[];
  badge: string;
  identifier: string;
}

export interface ResourceGroup extends ResourceEntry {
  children: (Entry & Pick<ResourceDetail, 'badge' | 'section'>)[];
}
