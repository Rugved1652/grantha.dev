import type { DocLink } from '@/Types/openapi.types';
import { object, str } from './values';

// Spec links can point to a local guide or a public HTTP(S) resource. Never
// turn an arbitrary scheme, credential or protocol-relative URL into a link.
export const docUrl = (input: unknown, base = '') => {
  const value = str(input).trim();
  if (
    !value ||
    value.includes('\\') ||
    Array.from(value).some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127) ||
    value.startsWith('//')
  )
    return;
  try {
    const isLocal = !/^[a-z][a-z0-9+.-]*:/i.test(value);
    const source = new URL(base, 'https://grantha.invalid/openapi.json');
    const url = new URL(value, source);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return;
    if (isLocal && (!base || base.startsWith('/'))) {
      if (url.pathname.startsWith('//')) return;
      return url.pathname + url.search + url.hash;
    }
    return url.href;
  } catch {
    return;
  }
};

export const docLink = (input: unknown, base?: string): DocLink | undefined => {
  const source = object(input);
  const url = docUrl(source.url ?? input, base);
  if (url) return { url, description: str(source.description) };
};
