import type { MetadataRoute } from 'next';
import { site } from '@/grantha.config';
import { settings } from '@/lib/settings';
import { editionPaths } from '@/lib/routing';

export const dynamic = 'force-static';

const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
  if (!site.origin) return [];
  const pages = new Set(['/', ...site.standalonePages]);
  for (const edition of settings.editions) {
    const primary =
      edition.locale === settings.base.locale && edition.version === settings.base.version;
    for (const segments of await editionPaths(edition)) {
      if (!segments.length && site.customHome) continue;
      const path = segments.length ? '/' + segments.map(encodeURIComponent).join('/') : '';
      pages.add((primary ? '' : edition.prefix) + path || '/');
    }
  }
  return Array.from(pages, (path) => ({ url: new URL(path, site.origin).href }));
};
export default sitemap;
