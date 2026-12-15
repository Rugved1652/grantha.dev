import { pointer } from './explorer';
import { isObject } from './values';

// A field named "example" or "default" can itself be a schema or response.
// Skip data positions only, never a map entry that happens to have that name.
const maps = new Set([
  'paths',
  'properties',
  'patternProperties',
  'responses',
  'webhooks',
  'headers',
  'securitySchemes',
  'schemas',
  'examples',
  'variables',
  'callbacks',
  'links',
  'requestBodies',
  'encoding',
  'mediaTypes',
  'pathItems',
  '$defs',
  'definitions',
  'parameters',
  'dependentSchemas',
  'additionalOperations',
  'content',
]);
const literals = new Set([
  'example',
  'enum',
  'const',
  'default',
  'value',
  'dataValue',
  'serializedValue',
]);

export const isLiteral = (path: string, value?: unknown) => {
  const parts = path.split('/');
  const key = parts.at(-1) ?? '';
  const parent = parts.at(-2) ?? '';
  if (parent === 'examples' && key.includes('~1')) return true; // Swagger 2 media examples
  if (maps.has(parent)) return false;
  return literals.has(key) || (key === 'examples' && Array.isArray(value)) || key.startsWith('x-');
};

// Bundlers can point into a templated path such as #/paths/~1books~1{isbn}.
// Encode the fragment without double-encoding existing percent escapes.
export const encodeReferences = (document: object) => {
  const seen = new WeakSet<object>();
  const visit = (node: unknown, path: string) => {
    if (!node || typeof node !== 'object' || seen.has(node) || isLiteral(path, node)) return;
    seen.add(node);
    if (isObject(node) && typeof node.$ref === 'string' && node.$ref.startsWith('#/'))
      node.$ref =
        '#' +
        node.$ref
          .slice(1)
          .replace(/[^\w!$&'()*+,./:;=?@~%-]+|%(?![\da-f]{2})/giu, encodeURIComponent);
    for (const [key, child] of Object.entries(node)) {
      if (child && typeof child === 'object') visit(child, path + pointer(key).slice(1));
    }
  };
  visit(document, '#');
};
