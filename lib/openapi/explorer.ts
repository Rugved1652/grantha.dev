import { object, str, type Node } from './values';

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
