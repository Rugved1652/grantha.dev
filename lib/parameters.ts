import type { Parameter } from '@/Types/openapi.types';
import { RequestInputError } from './languages';

const listValues = (input: string): string[] => {
  if (!input.trimStart().startsWith('[')) return input.split(',').map((item) => item.trim());
  const values: unknown = JSON.parse(input);
  if (!Array.isArray(values)) throw Error('Enter an array.');
  return values.map(String);
};
const entries = (raw: string, name: string) => {
  const obj: unknown = JSON.parse(raw);
  if (!obj || typeof obj !== 'object' || Array.isArray(obj))
    throw new RequestInputError('{name} must be a JSON object.', { name });
  return Object.entries(obj).map(([key, value]) => [key, String(value)] as const);
};

const completeQuery = (param: Parameter, raw: string) => {
  if (param.contentType === 'application/x-www-form-urlencoded') {
    if (!raw.trimStart().startsWith('{')) return raw.replace(/^\?/, '').replaceAll('#', '%23');
    return new URLSearchParams(Object.fromEntries(entries(raw, param.name))).toString();
  }
  // A full query string has no key. Keep an already serialized example intact.
  return /^(?:%[\da-f]{2}|[\w~-])+(?:\.[\w~-]+)*$/i.test(raw) ? raw : encodeURIComponent(raw);
};

const pathValue = (
  param: Parameter,
  values: string[],
  pairs: readonly (readonly [string, string])[] | undefined
) => {
  const { name, style, explode } = param;
  if (values.some((item) => item === '.' || item === '..')) throw Error('Invalid path value.');
  const key = encodeURIComponent(name);
  const items =
    pairs && explode
      ? pairs.map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v))
      : values.map(encodeURIComponent);
  if (style === 'label') return '.' + items.join(explode ? '.' : ',');
  if (style === 'matrix') {
    if (!explode) return ';' + key + '=' + items.join(',');
    return ';' + (pairs ? items : items.map((v) => key + '=' + v)).join(';');
  }
  return items.join(',');
};

export const addParam = (
  param: Parameter,
  raw: string,
  base: URL,
  headers: Map<string, string>,
  path: string
) => {
  const { location, name, style, explode, type, contentType } = param;
  if (!raw) return path;
  if (location === 'cookie') throw Error('Browser requests cannot set cookies manually.');
  if (location === 'querystring') {
    base.search = completeQuery(param, raw);
    return path;
  }
  const array = !contentType && type.endsWith('[]');
  const pairs = !contentType && type === 'object' ? entries(raw, name) : undefined;
  const items = array ? listValues(raw) : pairs ? pairs.flat() : [raw];
  if (location === 'path')
    return path.replaceAll('{' + name + '}', () => pathValue(param, items, pairs));
  if (location === 'header') {
    const data = pairs && explode ? pairs.map(([k, v]) => k + '=' + v) : items;
    headers.set(name, data.join(','));
  }
  if (location === 'query') {
    const query = base.searchParams;
    if (pairs && (style === 'deepObject' || explode)) {
      for (const [key, value] of pairs)
        query.append(style === 'deepObject' ? name + '[' + key + ']' : key, value);
    } else if (array && explode) items.forEach((item) => query.append(name, item));
    else {
      const separator =
        style === 'pipeDelimited'
          ? '|'
          : style === 'spaceDelimited'
            ? ' '
            : style === 'tabDelimited'
              ? '\t'
              : ',';
      query.append(name, items.join(separator));
    }
  }
  return path;
};

// Preserve separators between query fields and keep credentials encoded.
// Reserved characters may be unescaped inside explicitly opted-in values.
export const applyReserved = (url: URL, params: Parameter[], protectedKeys: string[]) => {
  const allow = new Set(
    params
      .filter((p) => p.location === 'query' && p.allowReserved && !protectedKeys.includes(p.name))
      .map((p) => p.name)
  );
  if (!allow.size) return;
  url.search = url.search
    .slice(1)
    .split('&')
    .map((pair) => {
      const boundary = pair.indexOf('=');
      if (
        boundary < 0 ||
        !allow.has(decodeURIComponent(pair.slice(0, boundary).replaceAll('+', ' ')))
      )
        return pair;
      return (
        pair.slice(0, boundary + 1) +
        pair.slice(boundary + 1).replace(/%[\da-f]{2}/gi, (token) => {
          const value = String.fromCharCode(parseInt(token.slice(1), 16));
          return ":/?[]@!$'()*,;".includes(value) ? value : token;
        })
      );
    })
    .join('&');
};
