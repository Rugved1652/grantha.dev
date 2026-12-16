import type { CodeSample } from '@/Types/resources.types';
import { pathOperations } from './methods';
import type { ApiResponse, IncomingOperation, MessageBody } from '@/Types/openapi.types';
import { docUrl, docLink } from './links';
import { field, media } from './schema';
import { list, object, str, type Node } from './values';

export const codeSamples = (operation: Node, base?: string): CodeSample[] => {
  const items = list(operation['x-codeSamples'] ?? operation['x-code-samples']);
  return items.flatMap((value, sourceIndex) => {
    const sample = object(value);
    const language = str(sample.lang) || str(sample.language);
    const source = str(sample.source);
    const link = docUrl(object(sample.source).$ref, base);
    if (!language || (!source.trim() && !link)) return [];
    return [{ sourceIndex, language, label: str(sample.label) || language, source, link }];
  });
};

const members = (value: unknown) =>
  Object.entries(object(value)).filter(([key]) => !key.startsWith('x-'));

export const responseHeaders = (source: unknown, base?: string) =>
  Object.entries(object(source)).map(([name, value]) => {
    const header = object(value);
    const media = object(Object.values(object(header.content))[0]);
    const item = field(
      name,
      header.schema ?? media.schema ?? {},
      Boolean(header.required),
      false,
      base
    );
    return { ...item, description: str(header.description) || item.description };
  });

export const responseLinks = (source: unknown) =>
  Object.entries(object(source)).map(([name, value]) => {
    const link = object(value);
    return {
      name,
      description: str(link.description),
      operationId: str(link.operationId),
      operationRef: str(link.operationRef),
    };
  });

export const messageBody = (value: unknown, base?: string): MessageBody | undefined => {
  if (!value) return;
  const body = object(value);
  return {
    description: str(body.description),
    required: Boolean(body.required),
    content: media(body.content, true, base),
  };
};

export const responseList = (source: unknown, base?: string): ApiResponse[] =>
  members(source).map(([status, value]) => {
    const response = object(value);
    return {
      status,
      description: str(response.description) || str(response.summary),
      headers: responseHeaders(response.headers, base),
      links: responseLinks(response.links),
      content: media(response.content, false, base),
    };
  });

// Inbound calls are documented independently. Never feed a callback
// expression or a webhook name to the browser as an outbound request URL.
const incoming = (
  name: string,
  item: unknown,
  base?: string,
  pattern?: string
): IncomingOperation[] =>
  pathOperations(object(item)).map(([method, value]) => {
    const op = object(value);
    return {
      name,
      pattern,
      method,
      title: str(op.summary) || str(op.operationId) || str(object(item).summary),
      description: str(op.description) || str(object(item).description),
      docs: docLink(op.externalDocs, base),
      body: messageBody(op.requestBody, base),
      responses: responseList(op.responses, base),
    };
  });

export const callbackList = (source: unknown, base?: string) =>
  Object.entries(object(source)).flatMap(([name, value]) =>
    members(value).flatMap(([pattern, item]) => incoming(name, item, base, pattern))
  );
export const webhookList = (source: unknown, base?: string) =>
  Object.entries(object(source)).flatMap(([name, item]) => incoming(name, item, base));
