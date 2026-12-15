import { pathOperations } from './methods';
import { parse } from 'yaml';
import { object, list, str } from './values';

type Target = Record<string, unknown>;
type Key = { key: string } | { wildcard: true };

const mapping = (value: unknown, name: string): Target => {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error('Expected a map at ' + name + '.');
  return object(value);
};

// Keep language files data-only. Support child names, quoted keys, indexes and
// wildcards in an Overlay target. No scripts, filters or recursive evaluation.
const selectors = (path: string): Key[] => {
  const keys: Key[] = [];
  if (!path.startsWith('$')) throw Error('Overlay targets must start with $.');
  const child =
    /(?:\.([\p{L}_][\p{L}\p{N}_]*|\*)|\[(?:(\*|0|[1-9]\d*)|'((?:[^'\\]|\\['\\])*)'|"((?:[^"\\]|\\["\\])*)")\])/uy;
  let index = 1;
  while (index < path.length) {
    child.lastIndex = index;
    const match = child.exec(path);
    if (!match) throw Error('Unsupported translation overlay target: ' + path);
    const name = match[1] ?? match[2];
    const key = name ?? (match[3] ?? match[4]).replace(/\\(.)/gu, '$1');
    if (['__proto__', 'prototype', 'constructor'].includes(key))
      throw Error('Invalid overlay target.');
    keys.push(name === '*' ? { wildcard: true } : { key });
    index = child.lastIndex;
  }
  return keys;
};

const targets = (document: Target, path: string) => {
  let nodes: unknown[] = [document];
  for (const step of selectors(path)) {
    const next = new Set<unknown>();
    for (const node of nodes) {
      if (!node || typeof node !== 'object') continue;
      if ('wildcard' in step) {
        for (const child of Object.values(node)) next.add(child);
      } else if (Object.hasOwn(node, step.key)) next.add(Reflect.get(node, step.key));
    }
    nodes = Array.from(next);
  }
  return nodes;
};

const writeText = (target: unknown, update: unknown) => {
  const fields = mapping(update, 'translation update');
  const item = mapping(target, 'translation target');
  for (const [name, value] of Object.entries(fields)) {
    if (
      !['summary', 'description', 'title', 'x-displayName'].includes(name) ||
      typeof value !== 'string'
    )
      throw Error('Only summary, description, title and x-displayName strings can be translated.');
    if (Object.hasOwn(item, name) && typeof item[name] !== 'string')
      throw Error('Translation would overwrite a non-text field.');
    item[name] = value;
  }
};

// Only allow fields on API documentation objects. An example can itself contain
// a key named "title". Never translate actual payloads, defaults or enum values.
const documentationObjects = (root: Target) => {
  const allowed = new WeakSet<object>();
  const visited = new WeakSet<object>();
  const visit = (value: unknown, map = false) => {
    if (!value || typeof value !== 'object' || visited.has(value)) return;
    visited.add(value);
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!map) allowed.add(value);
    for (const [name, child] of Object.entries(value)) {
      if (map) {
        visit(child);
        continue;
      }
      if (
        [
          'example',
          'incoming',
          'enum',
          'const',
          'default',
          'value',
          'externalValue',
          'dataValue',
          'serializedValue',
          'security',
          'discriminator',
          'requestBodyExpression',
          'mapping',
          'scopes',
        ].includes(name) ||
        (name.startsWith('x-') &&
          !['x-mcp', 'x-sdks', 'x-websockets', 'x-codeSamples', 'x-code-samples'].includes(name))
      )
        continue;
      if (name === 'examples' && Array.isArray(child)) continue;
      const isMap = [
        'properties',
        'paths',
        'additionalOperations',
        'webhooks',
        'mediaTypes',
        'pathItems',
        'responses',
        'content',
        'headers',
        'securitySchemes',
        'schemas',
        'examples',
        'variables',
        'callbacks',
        'links',
        'requestBodies',
        'encoding',
        'patternProperties',
        '$defs',
        'dependentSchemas',
      ].includes(name);
      visit(child, isMap || (name === 'parameters' && !Array.isArray(child)));
    }
  };
  visit(root);
  return allowed;
};

const overlay = (document: Target, data: Target) => {
  if (
    !/^1\.[01]\.\d+$/.test(str(data.overlay)) ||
    !Array.isArray(data.actions) ||
    !data.actions.length
  )
    throw Error('Expected a 1.0 or 1.1 translation overlay with actions.');
  const allowed = documentationObjects(document);
  for (const value of data.actions) {
    const action = mapping(value, 'action');
    if (!action.update || Object.hasOwn(action, 'remove') || Object.hasOwn(action, 'copy'))
      throw Error('Translation overlays support text updates only.');
    const path = str(action.target);
    // Validate even if this version does not contain the target.
    writeText({}, action.update);
    for (const node of targets(document, path)) {
      if (!node || typeof node !== 'object' || !allowed.has(node))
        throw Error('An overlay can only update documentation objects: ' + path);
      writeText(node, action.update);
    }
  }
};

// Validate the whole language file. Shared keys can be missing in one
// version, but a typo or a non-text update should still fail the build.
const localizedFields = (input: unknown, section: 'tags' | 'operations') => {
  const entries = mapping(input ?? {}, section);
  const field = section === 'tags' ? 'x-displayName' : 'summary';
  return new Map(
    Object.entries(entries).map(([name, value]) => {
      const fields = typeof value === 'string' ? { [field]: value } : value;
      writeText({}, fields);
      return [name, fields];
    })
  );
};

export const translateDocument = (document: Target, raw: string) => {
  const data = mapping(parse(raw, { maxAliasCount: 100 }), 'language file');
  if (data.overlay !== undefined) return overlay(document, data);
  for (const key of Object.keys(data))
    if (!['info', 'tags', 'operations'].includes(key))
      throw Error('Unknown translation section: ' + key);
  if (data.info !== undefined) writeText(document.info, data.info);
  const tags = localizedFields(data.tags, 'tags');
  const operations = localizedFields(data.operations, 'operations');
  const names = new Set<string>();
  for (const tag of list(document.tags)) {
    const name = str(object(tag).name);
    names.add(name);
    if (tags.has(name)) writeText(tag, tags.get(name));
  }
  for (const [path, route] of Object.entries(object(document.paths))) {
    if (!path.startsWith('/')) continue;
    for (const [, operation] of pathOperations(object(route))) {
      const op = object(operation);
      const id = str(op.operationId);
      if (id && operations.has(id)) writeText(op, operations.get(id));
      // Top-level tag definitions are optional in OpenAPI.
      for (const name of list(op.tags).map(str)) {
        if (!tags.has(name) || names.has(name)) continue;
        const tag = { name };
        writeText(tag, tags.get(name));
        if (document.tags === undefined) document.tags = [];
        list(document.tags).push(tag);
        names.add(name);
      }
    }
  }
};
