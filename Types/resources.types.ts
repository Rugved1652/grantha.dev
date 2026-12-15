import type { Entry, DocLink } from './openapi.types';

export interface CodeSample {
  language: string;
  label: string;
  source: string;
  link?: string;
}

export interface Sdk {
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
  name: string;
  title: string;
  description: string;
  tags: string[];
  uri: string;
  mimeType: string;
  arguments: { name: string; description: string; required: boolean }[];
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
  messages: { title: string; json: string }[];
  incoming?: string;
}

export type ResourceKind = 'specification' | 'sdks' | 'mcp' | 'websockets';

export interface ResourceEntry extends Entry {
  kind: ResourceKind;
}
