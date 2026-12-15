import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { swaggerOperations } from './swagger';
import { validateDocument } from './validate';
import { pathOperations } from './methods';
import { parse } from 'yaml';
import { translateDocument } from './translations';
import { site } from '@/grantha.config';
import type { Catalog, Credential, Operation, Parameter } from '@/Types/openapi.types';
import { explicitExample, field } from './schema';
import { asText, firstDefined, list, object, str } from './values';
import { docLink, docUrl } from './links';
import { codeSamples, callbackList, responseList, messageBody, webhookList } from './operations';

const slugify = (id: string) =>
  id
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');

const parameters = (values: unknown[], base?: string): Parameter[] => {
  const params = new Map<string, Parameter>();
  for (const value of values) {
    const param = object(value);
    const name = str(param.name);
    const location = str(param.in);
    const [contentType, rawMedia] = Object.entries(object(param.content))[0] ?? [];
    const parameterMedia = object(rawMedia);
    const rawSchema = param.schema ?? parameterMedia.schema;
    const schema = object(rawSchema);
    const details = field(
      name,
      rawSchema ?? {},
      Boolean(param.required) || location === 'path',
      true,
      base
    );
    const initial = firstDefined(
      explicitExample(param),
      explicitExample(parameterMedia),
      schema.example,
      list(schema.examples)[0],
      schema.default,
      schema.const
    );
    const style = str(param.style) || (['query', 'cookie'].includes(location) ? 'form' : 'simple');
    params.set(`${location}:${name}`, {
      ...details,
      location,
      deprecated: Boolean(param.deprecated),
      allowReserved: Boolean(param.allowReserved),
      contentType,
      style,
      explode: Boolean(param.explode ?? style === 'form'),
      description: str(param.description) || details.description,
      exampleValue:
        initial === undefined || typeof initial === 'object'
          ? details.exampleValue
          : asText(initial),
      initial: asText(initial) || (details.required ? (details.choices[0] ?? '') : ''),
    });
  }
  return [...params.values()];
};

const credentials = (security: unknown, schemes: Record<string, unknown>): Credential[][] =>
  list(security).map((requirement) =>
    Object.keys(object(requirement)).map((id) => {
      const def = object(schemes[id]);
      const scheme = def.type === 'http' ? str(def.scheme).toLowerCase() : str(def.type);
      return {
        id,
        scheme,
        scopes: list(object(requirement)[id]).map(str),
        name: str(def.name) || 'Authorization',
        location: str(def.in) || 'header',
        description: str(def.description),
      };
    })
  );

const servers = (value: unknown) => {
  const entries = list(value).map((item) => {
    const server = object(item);
    const variables = Object.entries(object(server.variables)).map(([name, raw]) => {
      const variable = object(raw);
      return { name, choices: list(variable.enum).map(asText), value: asText(variable.default) };
    });
    const template = str(server.url);
    const url = template.replace(
      /\{([^}]+)\}/g,
      (_, key: string) => variables.find((variable) => variable.name === key)?.value ?? ''
    );
    return {
      url,
      template,
      variables,
      name: str(server.name) || str(server.description) || (variables.length ? 'Server' : url),
    };
  });
  return entries.length
    ? entries
    : [{ url: '/', template: '/', variables: [], name: 'Same origin' }];
};

export const createCatalog = (document: unknown): Catalog => {
  const root = object(document);
  const doc = root.swagger === '2.0' ? swaggerOperations(root) : root;
  // OpenAPI 3.2 resolves description URIs against $self. A relative API
  // server still resolves against the retrieval location (OAS §4.5.2.1).
  const documentBase = docUrl(doc.$self);
  const info = object(doc.info);
  const schemes = object(object(doc.components).securitySchemes);
  const operations: Operation[] = [];
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const tags = new Map(list(doc.tags).map((tag) => [str(object(tag).name), object(tag)]));
  const groups = new Set(tags.keys());
  for (const [path, item] of Object.entries(object(doc.paths))) {
    if (!path.startsWith('/')) continue;
    const route = object(item);
    for (const [method, value] of pathOperations(route)) {
      const op = object(value);
      const id = str(op.operationId) || `${method} ${path}`;
      if (ids.has(id)) throw new Error(`Duplicate operationId: ${id}`);
      ids.add(id);
      const base = slugify(id) || slugify(method) || 'operation';
      let slug = base;
      for (let i = 2; slugs.has(slug); i++) slug = `${base}-${i}`;
      slugs.add(slug);
      const group = str(list(op.tags)[0]) || 'Endpoints';
      groups.add(group);
      const auth = credentials(op.security ?? doc.security, schemes);
      const protectedNames = auth.flat();
      // Some exporters also list a security scheme as a normal parameter.
      // Render only the masked credential field for those names.
      const params = parameters(
        [...list(route.parameters), ...list(op.parameters)],
        documentBase
      ).filter(
        (param) =>
          !protectedNames.some(
            (item) =>
              item.location === param.location &&
              (item.location === 'header'
                ? item.name.toLowerCase() === param.name.toLowerCase()
                : item.name === param.name)
          )
      );
      operations.push({
        id,
        slug,
        method,
        path,
        group,
        groupLabel:
          str(tags.get(group)?.['x-displayName']) || str(tags.get(group)?.summary) || undefined,
        icon: str(tags.get(group)?.['x-icon']) || undefined,
        url: `${site.reference}/${encodeURIComponent(slug)}`,
        title: str(op.summary) || id,
        tags: list(op.tags).map(str),
        docs: docLink(op.externalDocs, documentBase),
        mcpHidden: Boolean(
          object(object(op['x-mcp']).docs).hide ?? object(object(route['x-mcp']).docs).hide
        ),
        samples: codeSamples(op, documentBase),
        callbacks: callbackList(op.callbacks, documentBase),
        description: str(op.description),
        deprecated: Boolean(op.deprecated),
        servers: servers(op.servers ?? route.servers ?? doc.servers),
        parameters: params,
        auth,
        body: messageBody(op.requestBody, documentBase),
        responses: responseList(op.responses, documentBase),
      });
    }
  }
  const order = [...groups];
  operations.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  return {
    webhooks: webhookList(doc.webhooks, documentBase),
    specVersion: str(doc.openapi) || str(doc.swagger),
    docs: docLink(doc.externalDocs, documentBase),
    tagDocs: Object.fromEntries(
      [...tags].flatMap(([key, tag]) => {
        const link = docLink(tag.externalDocs, documentBase);
        return link ? [[key, link]] : [];
      })
    ),
    tags: Object.fromEntries(
      list(doc.tags).map((tag) => [str(object(tag).name), str(object(tag).description)])
    ),
    title: str(info.title),
    version: str(info.version),
    description: str(info.description),
    operations,
  };
};

export const parseSpec = async (raw: string, translations: readonly string[] = []) => {
  const document = object(parse(raw, { maxAliasCount: 100 }));
  for (const layer of translations) translateDocument(document, layer);
  const validated = await validateDocument(document);
  return { document, catalog: createCatalog(validated) };
};

// Build workers render many operation pages. Share parsing within each worker while
// still reloading edits on the next development request.
const cache = new Map<
  string,
  { raw: string; layers: string[]; value: ReturnType<typeof parseSpec> }
>();
export const readSpec = async (file: string, locale: string, layers: string[]) => {
  const raw = await readFile(resolve(file), 'utf8');
  const key = JSON.stringify([file, locale]);
  const previous = cache.get(key);
  if (
    previous &&
    previous.raw === raw &&
    layers.length === previous.layers.length &&
    layers.every((value, index) => value === previous.layers[index])
  )
    return previous.value;
  const value = parseSpec(raw, layers);
  cache.set(key, { raw, layers, value });
  return value;
};
