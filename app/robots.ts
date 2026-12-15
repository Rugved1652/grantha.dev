import { site } from '@/grantha.config';
import type { MetadataRoute } from 'next';

const robots = (): MetadataRoute.Robots => ({
  rules: { userAgent: '*', allow: '/', disallow: ['/sandbox/', '/api/'] },
  sitemap: site.origin + '/sitemap.xml',
});

export default robots;
