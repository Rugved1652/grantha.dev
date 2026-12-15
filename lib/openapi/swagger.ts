import { list, object, str } from './values';
import { pathOperations } from './methods';

type Node = Record<string, unknown>;
const mimeTypes = (value: unknown, fallback: string) =>
  list(value).length ? list(value).map(str) : [fallback];
const schema = (parameter: Node) =>
  parameter.type === 'file'
    ? { type: 'string', format: 'binary', description: parameter.description }
    : parameter;

const asParameter = (field: Node) => {
  const format = str(field.collectionFormat);
  const style =
    format === 'ssv'
      ? 'spaceDelimited'
      : format === 'pipes'
        ? 'pipeDelimited'
        : format === 'tsv'
          ? 'tabDelimited'
          : undefined;
  return { ...field, schema: schema(field), style, explode: format === 'multi' };
};

const requestBody = (parameters: Node[], consumes: unknown) => {
  const body = parameters.find((item) => item.in === 'body');
  const parts = parameters.filter((item) => item.in === 'formData');
  if (!body && !parts.length) return;
  const data = body?.schema ?? {
    type: 'object',
    properties: Object.fromEntries(parts.map((part) => [str(part.name), schema(part)])),
    required: parts.filter((part) => part.required).map((part) => str(part.name)),
  };
  const fallback = body
    ? 'application/json'
    : parts.some((part) => part.type === 'file')
      ? 'multipart/form-data'
      : 'application/x-www-form-urlencoded';
  return {
    description: body?.description,
    required: Boolean(body?.required || parts.some((part) => part.required)),
    content: Object.fromEntries(
      mimeTypes(consumes, fallback).map((mime) => [mime, { schema: data }])
    ),
  };
};

const asResponse = (value: unknown, produces: unknown) => {
  const response = object(value);
  const examples = object(response.examples);
  const mimes = new Set([
    ...Object.keys(examples),
    ...(response.schema ? mimeTypes(produces, 'application/json') : []),
  ]);
  const headers = Object.fromEntries(
    Object.entries(object(response.headers)).map(([key, value]) => [
      key,
      asParameter(object(value)),
    ])
  );
  return {
    ...response,
    headers,
    content: Object.fromEntries(
      [...mimes].map((mime) => [
        mime,
        {
          schema: response.schema ? schema(object(response.schema)) : undefined,
          example: examples[mime],
        },
      ])
    ),
  };
};

const servers = (doc: Node, op: Node) => {
  const host = str(doc.host),
    base = str(doc.basePath) || '/';
  if (!host) return [{ url: base }];
  const schemes = list(op.schemes ?? doc.schemes);
  return (schemes.length ? schemes : ['']).map((scheme) => ({
    url: (scheme ? str(scheme) + ':' : '') + '//' + host + base,
  }));
};

// Project a dereferenced Swagger 2.0 document into Grantha's operation model.
// The public document and explorer always use the author's original vocabulary.
export const swaggerOperations = (doc: Node): Node => {
  const paths = Object.entries(object(doc.paths)).map(([path, item]) => {
    const route = object(item);
    const methods = pathOperations(route).map(([method, value]) => {
      const op = object(value);
      const params = new Map<string, Node>();
      for (const param of [...list(route.parameters), ...list(op.parameters)].map(object))
        params.set(str(param.in) + ':' + str(param.name), param);
      const fields = [...params.values()];
      const responses = Object.entries(object(op.responses)).map(([key, response]) => [
        key,
        asResponse(response, op.produces ?? doc.produces),
      ]);
      return [
        method.toLowerCase(),
        {
          ...op,
          servers: servers(doc, op),
          parameters: fields.filter((p) => p.in !== 'body' && p.in !== 'formData').map(asParameter),
          requestBody: requestBody(fields, op.consumes ?? doc.consumes),
          responses: Object.fromEntries(responses),
        },
      ];
    });
    return [path, Object.fromEntries(methods)];
  });
  return {
    ...doc,
    paths: Object.fromEntries(paths),
    components: { securitySchemes: doc.securityDefinitions },
  };
};
