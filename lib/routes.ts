import { site } from '@/grantha.config';
import type { EditionMenu } from '@/Types/documentation.types';
export const scopedPath = (prefix: string, path: string) =>
  path === '/' ? prefix || '/' : prefix + path;

// Rewrite only this documentation site's own paths. Keep external links,
// protocol-relative URLs, anchors, downloads and the marketing site unchanged.
export const documentLink = (prefix: string, href: string) => {
  if (!prefix) return href;
  const path = href.split(/[?#]/)[0];
  const local = [
    site.guides,
    site.reference,
    '/specification',
    '/sdks',
    '/mcp',
    '/websockets',
  ].some((base) => path === base || path.startsWith(base + '/'));
  if (local || path === site.download || path === site.search || (!site.customHome && path === '/'))
    return prefix + (path === '/' ? href.slice(1) : href);
  return href;
};

export const menuPath = (menu: EditionMenu, pathname: string, locale: string, version: string) => {
  const destination = '/' + locale + '/' + version;
  const current = pathname.slice(menu.prefix.length).replace(/\/$/, '') || '/';
  const table = menu.destinations[destination];
  return scopedPath(destination, table?.[current] ?? current);
};
