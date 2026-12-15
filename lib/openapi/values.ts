export type Node = Record<string, unknown>;
export const isObject = (value: unknown): value is Node =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);
export const object = (value: unknown): Node => (isObject(value) ? value : {});
export const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
export const str = (value: unknown): string => (typeof value === 'string' ? value : '');
export const asText = (value: unknown): string =>
  typeof value === 'string' ? value : (JSON.stringify(value) ?? '');
export const firstDefined = (...values: unknown[]) => values.find((value) => value !== undefined);
