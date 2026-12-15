import type { CodeSample } from './resources.types';

export interface DocLink {
  url: string;
  description: string;
}

export interface Entry {
  icon?: string;
  iconLabel?: string;
  title: string;
  url: string;
  description: string;
}

export interface Endpoint extends Entry {
  id: string;
  slug: string;
  group: string;
  groupLabel?: string;
  path: string;
  method: string;
  deprecated: boolean;
}

export type NavigationEndpoint = Omit<Endpoint, 'description' | 'slug'>;

export interface SchemaField {
  name: string;
  type: string;
  format: string;
  description: string;
  required: boolean;
  choices: string[];
  defaultValue?: string;
  exampleValue?: string;
  minimum?: number;
  maximum?: number;
  fields: SchemaField[];
  constraints?: { key: string; value: string }[];
  docs?: DocLink;
  deprecated?: boolean;
}
export interface Parameter extends SchemaField {
  location: string;
  initial: string;
  style: string;
  explode: boolean;
  allowReserved?: boolean;
  contentType?: string;
}
export interface Media {
  mime: string;
  schema: SchemaField;
  example: string;
  generated?: boolean;
  externalExamples?: DocLink[];
  examples: { name: string; value: string }[];
}
export interface ApiResponse {
  status: string;
  description: string;
  content: Media[];
  headers: SchemaField[];
  links: { name: string; description: string; operationId: string; operationRef: string }[];
}
export interface Credential {
  scopes?: string[];
  id: string;
  name: string;
  location: string;
  scheme: string;
  description: string;
}
export interface Server {
  url: string;
  name: string;
  template: string;
  variables: { name: string; choices: string[]; value: string }[];
}
export interface MessageBody {
  required: boolean;
  description: string;
  content: Media[];
}
export interface IncomingOperation {
  name: string;
  pattern?: string;
  method: string;
  title: string;
  description: string;
  docs?: DocLink;
  body?: MessageBody;
  responses: ApiResponse[];
}

export interface Operation extends Endpoint {
  servers: Server[];
  docs?: DocLink;
  samples: CodeSample[];
  callbacks: IncomingOperation[];
  tags: string[];
  mcpHidden?: boolean;
  parameters: Parameter[];
  auth: Credential[][];
  body?: MessageBody;
  responses: ApiResponse[];
}
export interface Catalog {
  tags: Record<string, string>;
  docs?: DocLink;
  tagDocs: Record<string, DocLink>;
  specVersion: string;
  title: string;
  version: string;
  description: string;
  operations: Operation[];
  webhooks: IncomingOperation[];
}
