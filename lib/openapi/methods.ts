import { object } from './values';

// Fixed fields use lower case in a Path Item. Additional operations retain
// their declared HTTP spelling on the wire, including mixed-case methods.
const methods = new Set([
  'get',
  'post',
  'put',
  'patch',
  'delete',
  'head',
  'options',
  'trace',
  'query',
]);

export const pathOperations = (path: Record<string, unknown>) => {
  const fixed = Object.entries(path)
    .filter(([key]) => methods.has(key))
    .map(([key, op]) => [key.toUpperCase(), op] as const);
  const extra = Object.entries(object(path.additionalOperations));
  return [...fixed, ...extra];
};
