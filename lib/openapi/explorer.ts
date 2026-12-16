import { isObject, object, str, type Node } from './values';

// Each section presents a short list while the JSON Pointer can address
// any node, including a nested operation, callback or schema property.
export const pointer = (...keys: string[]) =>
  '#/' +
  keys.map((key) => encodeURIComponent(key.replaceAll('~', '~0').replaceAll('/', '~1'))).join('/');
export const pointerKeys = (hash: string) => {
  if (!hash.startsWith('#/')) return [];
  try {
    return hash
      .slice(2)
      .split('/')
      .map((part) => decodeURIComponent(part).replaceAll('~1', '/').replaceAll('~0', '~'));
  } catch {
    return [];
  }
};
export const atPointer = (document: Node, keys: string[]): unknown => {
  let node: unknown = document;
  for (const key of keys) {
    if (!node || typeof node !== 'object' || !Object.hasOwn(node, key)) return;
    node = (node as Node)[key];
  }
  return node;
};

export const localRefs = (value: unknown, document: Node) => {
  const found = new Set<string>();
  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    for (const [key, child] of Object.entries(node)) {
      if (key === '$ref' && typeof child === 'string' && child.startsWith('#/')) {
        const parts = pointerKeys(child);
        if (parts.length && atPointer(document, parts) !== undefined) found.add(pointer(...parts));
      } else visit(child);
    }
  };
  visit(value);
  return [...found];
};

// Resolve only local schema branches for the selected preview. Preserve literals
// inside examples and share object identity so field() can stop at cycles.
export const resolvePreviewSchema = (value: unknown, doc: Node) => {
  const visited = new WeakMap<object, Node>();
  const visit = (input: unknown, depth: number): unknown => {
    if (!isObject(input) || depth > 10) return input;
    if (visited.has(input)) return visited.get(input);
    const node: Node = Object.create(null);
    visited.set(input, node);
    const keys = pointerKeys(str(input.$ref));
    if (keys.length) {
      const source = visit(atPointer(doc, keys), depth + 1);
      if (isObject(source)) Object.assign(node, source);
    }
    Object.assign(node, input);
    for (const map of ['properties', 'patternProperties']) {
      if (isObject(input[map])) {
        node[map] = Object.fromEntries(
          Object.entries(input[map]).map(([name, child]) => [name, visit(child, depth + 1)])
        );
      }
    }
    for (const key of ['items', 'additionalProperties']) {
      if (isObject(input[key])) node[key] = visit(input[key], depth + 1);
    }
    for (const key of ['allOf', 'anyOf', 'oneOf', 'prefixItems']) {
      if (Array.isArray(input[key])) node[key] = input[key].map((child) => visit(child, depth + 1));
    }
    return node;
  };
  return visit(value, 0);
};

export const previewHash = (id: string, field = '', example = '') => {
  const params = new URLSearchParams();
  if (field) params.set('field', field);
  if (example) params.set('example', example);
  return '#preview' + id.slice(1) + (params.size ? '?' + params : '');
};

// Prefer a precise match (for example, one code sample inside an operation).
// A path or extension root opens its first documented child.
export const relatedPreview = <T extends { id: string; source?: string }>(
  items: T[],
  id: string
) => {
  let parent: T | undefined;
  let length = 0;
  let child: T | undefined;
  for (const item of items) {
    for (const path of [item.id, item.source]) {
      if (!path) continue;
      if (path === id) return item;
      if (id.startsWith(path + '/') && path.length > length) {
        parent = item;
        length = path.length;
      }
      if (!child && path.startsWith(id + '/')) child = item;
    }
  }
  return child ?? parent;
};

export interface SpecRow {
  id: string;
  name: string;
  section: string;
  text: string;
}
const collections = new Set([
  'paths',
  'webhooks',
  'tags',
  'servers',
  'security',
  'definitions',
  'securityDefinitions',
  'parameters',
  'responses',
]);

export const specRows = (doc: Node) => {
  const rows: SpecRow[] = [];
  const add = (section: string, name: string, keys: string[], value: unknown) => {
    const id = pointer(...keys);
    rows.push({
      id,
      section,
      name,
      text: [section, name, id, JSON.stringify(value)].join(' ').toLowerCase(),
    });
  };
  const members = (section: string, keys: string[], value: unknown) => {
    const entries = Object.entries(Array.isArray(value) ? value : object(value));
    if (!entries.length) add(section, section, keys, value);
    for (const [key, child] of entries) {
      const name = Array.isArray(value)
        ? str(object(child).name) || str(object(child).url) || String(Number(key) + 1)
        : key;
      add(section, name, [...keys, key], child);
    }
  };
  // Nothing disappears when an author includes an unfamiliar extension or keyword.
  for (const [key, value] of Object.entries(doc)) {
    if (key === 'components' && Object.keys(object(value)).length) {
      for (const [category, group] of Object.entries(object(value)))
        members('components.' + category, [key, category], group);
    } else if (collections.has(key)) members(key, [key], value);
    else add(key.startsWith('x-') ? 'Extensions' : 'Overview', key, [key], value);
  }
  return rows;
};
