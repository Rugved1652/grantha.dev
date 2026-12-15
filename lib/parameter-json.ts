import type { Parameter } from '@/Types/openapi.types';
import { keyFor } from '@/lib/request';

// Leave strings like "001" intact. Preserve numeric tokens without converting IDs to JS numbers.
const literal = (raw: string, type: string): string => {
  if (type === 'integer' && /^-?(?:0|[1-9]\d*)$/.test(raw)) return raw;
  if (type === 'number' && /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(raw)) return raw;
  if (type === 'boolean' && ['true', 'false'].includes(raw)) return raw;
  if (type.endsWith('[]') && !raw.startsWith('[')) {
    return (
      '[' +
      raw
        .split(',')
        .map((item) => literal(item.trim(), type.slice(0, -2)))
        .join(',') +
      ']'
    );
  }
  if (type === 'object' || type.endsWith('[]')) {
    try {
      const value: unknown = JSON.parse(raw);
      if (value && typeof value === 'object' && Array.isArray(value) === type.endsWith('[]'))
        return raw;
    } catch {
      /* Keep partially typed parameters visible as text. */
    }
  }
  return JSON.stringify(raw);
};

export const parameterJson = (items: Parameter[], fields: Record<string, string>) => {
  const entries = items.flatMap((item) => {
    const raw = fields[keyFor(item)];
    if (!raw) return [];
    return [JSON.stringify(item.name) + ': ' + literal(raw, item.type)];
  });
  return '{' + entries.join(',') + '}';
};
