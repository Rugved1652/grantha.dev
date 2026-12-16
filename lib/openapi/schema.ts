import type { Media, SchemaField } from '@/Types/openapi.types';
import { resolvePreviewSchema } from './explorer';

import { isObject, object, str, list, asText, firstDefined, type Node } from './values';
import { docLink, docUrl } from './links';
const number = (value: unknown) => (typeof value === 'number' ? value : undefined);
const maxDepth = 10;

// Compare along the current branch only. The same component can be reused by sibling fields.
type Branch = unknown[];
const repeated = (path: Branch, value: unknown) => path.length >= maxDepth || path.includes(value);
const flatten = (value: unknown, path: Branch = []): Node => {
  const schema = object(value);
  if (repeated(path, value)) return {};
  return list(schema.allOf).reduce<Node>((base, item) => {
    const next = flatten(item, [...path, value]);
    return {
      ...next,
      ...base,
      properties: { ...object(next.properties), ...object(base.properties) },
      required: [...list(next.required), ...list(base.required)],
    };
  }, schema);
};

const variants = (schema: Node) => list(schema.oneOf ?? schema.anyOf);
const typeLabel = (value: unknown, path: Branch = []): string => {
  if (value === false) return 'never';
  if (value === true) return 'any';
  const schema = object(value);
  if (repeated(path, schema)) return 'object';
  const options = variants(schema);
  const next = [...path, schema];
  if (options.length) return [...new Set(options.map((item) => typeLabel(item, next)))].join(' | ');
  if (schema.items) {
    const label = typeLabel(schema.items, next);
    return (label.includes(' | ') ? '(' + label + ')' : label) + '[]';
  }
  const type =
    list(schema.type).join(' | ') || str(schema.type) || (schema.properties ? 'object' : 'string');
  return schema.nullable ? `${type} | null` : type;
};

const rules = [
  'minLength',
  'maxLength',
  'pattern',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'multipleOf',
  'minItems',
  'maxItems',
  'uniqueItems',
  'minProperties',
  'maxProperties',
  'contentEncoding',
  'contentMediaType',
  'readOnly',
  'writeOnly',
  'xml',
] as const;

const properties = (schema: Node, request: boolean) =>
  Object.entries(object(schema.properties)).filter(
    ([, child]) => !object(child)[request ? 'readOnly' : 'writeOnly']
  );

export const field = (
  name: string,
  value: unknown,
  required: boolean,
  request = true,
  base?: string,
  path: Branch = []
): SchemaField => {
  const schema = flatten(value);
  const schemaBase = docUrl(schema.$id, base) ?? base;
  const item = schema.items ? flatten(schema.items) : schema;
  const childBase = schema.items ? (docUrl(item.$id, schemaBase) ?? schemaBase) : schemaBase;
  const children: SchemaField[] = [];
  const example = firstDefined(schema.example, list(schema.examples)[0]);
  if (!repeated(path, value) && !(schema.items && path.includes(schema.items))) {
    const next = schema.items ? [...path, value, schema.items] : [...path, value];
    for (const [key, child] of properties(item, request)) {
      children.push(field(key, child, list(item.required).includes(key), request, childBase, next));
    }
    variants(item).forEach((child, i) => {
      children.push(
        field(str(object(child).title) || `Option ${i + 1}`, child, false, request, childBase, next)
      );
    });
    list(item.prefixItems).forEach((child, index) =>
      children.push(field('[' + index + ']', child, false, request, childBase, next))
    );
    for (const [pattern, child] of Object.entries(object(item.patternProperties)))
      children.push(field(pattern, child, false, request, childBase, next));
    if (isObject(item.additionalProperties)) {
      children.push(field('[key]', item.additionalProperties, false, request, childBase, next));
    }
  }
  return {
    name,
    type: typeLabel(typeof value === 'boolean' ? value : schema),
    docs: docLink(schema.externalDocs, schemaBase),
    deprecated: Boolean(schema.deprecated),
    constraints: rules.flatMap((key) =>
      schema[key] === undefined || schema[key] === false
        ? []
        : [{ key, value: asText(schema[key]) }]
    ),
    required,
    description: str(schema.description),
    format: str(schema.format),
    choices: (schema.const !== undefined ? [schema.const] : list(schema.enum)).map(asText),
    exampleValue: ['string', 'number', 'boolean'].includes(typeof example)
      ? asText(example)
      : undefined,
    defaultValue: schema.default === undefined ? undefined : asText(schema.default),
    minimum: number(schema.minimum),
    maximum: number(schema.maximum),
    fields: children,
  };
};

export const explicitExample = (value: Node): unknown => {
  if (value.example !== undefined) return value.example;
  for (const raw of Object.values(object(value.examples))) {
    const example = object(raw);
    const data = firstDefined(example.dataValue, example.value, example.serializedValue);
    if (data !== undefined) return data;
  }
};

const formats = new Map([
  ['date', '2026-01-01'],
  ['date-time', '2026-01-01T00:00:00Z'],
  ['email', 'user@example.com'],
  ['uri', 'https://example.com'],
  ['uuid', '550e8400-e29b-41d4-a716-446655440000'],
]);
const sample = (value: unknown, request: boolean, path: Branch = []): unknown => {
  if (value === false) return undefined;
  if (value === true || repeated(path, value)) return null;
  const next = [...path, value];
  const schema = flatten(value);
  if (schema.example !== undefined) return schema.example;
  const suggested = firstDefined(
    list(schema.examples)[0],
    schema.default,
    schema.const,
    list(schema.enum)[0]
  );
  if (suggested !== undefined) return suggested;
  if (variants(schema).length) {
    const choice = variants(schema).find((item) => item !== false);
    return choice === undefined ? undefined : sample(choice, request, next);
  }
  if (schema.maxItems === 0) return [];
  if (list(schema.prefixItems).length)
    return list(schema.prefixItems).map((child) => sample(child, request, next));
  if (schema.items === false) return [];
  if (schema.items) return next.includes(schema.items) ? [] : [sample(schema.items, request, next)];
  if (schema.properties || schema.type === 'object') {
    return Object.fromEntries(
      properties(schema, request).map(([key, child]) => [key, sample(child, request, next)])
    );
  }
  const types = list(schema.type);
  switch (types.length ? (types.find((item) => item !== 'null') ?? 'null') : schema.type) {
    case 'array':
      return [];
    case 'object':
      return {};
    case 'boolean':
      return false;
    case 'integer':
    case 'number':
      return number(schema.minimum) ?? Math.min(0, number(schema.maximum) ?? 0);
    case 'null':
      return null;
    default:
      return formats.get(str(schema.format)) ?? 'string';
  }
};

// Protocol extensions use the same field model as HTTP. Only resolve the schema,
// since strings such as "$ref" can be literal data in a message example.
export const jsonContract = (
  schema: unknown,
  example: unknown,
  document: Node,
  request: boolean
) => {
  const value = schema === undefined ? undefined : resolvePreviewSchema(schema, document);
  const payload = example === undefined && value !== undefined ? sample(value, request) : example;
  return {
    json: JSON.stringify(payload, null, 2) || undefined,
    schema: value === undefined ? undefined : field('body', value, false, request),
  };
};

export const media = (value: unknown, request = false, base?: string): Media[] =>
  Object.entries(object(value))
    .filter(([mime]) => mime.includes('/'))
    .map(([mime, entry]) => {
      const item = object(entry);
      const schema = item.schema ?? item.itemSchema;
      const given = explicitExample(item);
      const example =
        given !== undefined ? given : schema !== undefined ? sample(schema, request) : undefined;
      const format = (data: unknown) => {
        if (data === undefined) return '';
        if (item.itemSchema !== undefined && item.schema === undefined) {
          const row = asText(data);
          if (mime === 'text/event-stream') return 'data: ' + row + '\n\n';
          if (mime.endsWith('ndjson') || mime.endsWith('jsonl')) return JSON.stringify(data) + '\n';
          if (mime === 'application/json-seq') return '\x1e' + JSON.stringify(data) + '\n';
        }
        return mime.includes('json') || typeof data === 'object'
          ? (JSON.stringify(data, null, 2) ?? '')
          : asText(data);
      };
      const named = Object.entries(object(item.examples));
      const externalExamples = named.flatMap(([name, raw]) => {
        const entry = object(raw);
        const url = docUrl(entry.externalValue, base);
        return url ? [{ url, description: str(entry.summary) || name }] : [];
      });
      const examples = named.flatMap(([name, raw]) => {
        const entry = object(raw);
        const data = firstDefined(entry.dataValue, entry.value);
        const value =
          typeof entry.serializedValue === 'string'
            ? entry.serializedValue
            : data === undefined
              ? undefined
              : format(data);
        return value === undefined ? [] : [{ name: str(entry.summary) || name, value }];
      });
      return {
        mime,
        schema: field('body', schema ?? { type: 'any' }, false, request, base),
        externalExamples,
        examples,
        generated:
          given === undefined &&
          example !== undefined &&
          schema !== undefined &&
          object(schema).example === undefined &&
          !list(object(schema).examples).length,
        example: examples[0]?.value ?? format(example),
      };
    })
    .sort((a, b) => Number(b.mime === 'application/json') - Number(a.mime === 'application/json'));
