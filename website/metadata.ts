import type { Metadata } from 'next';
import { site } from '@/grantha.config';

export const productMetadata = (path: string, label: string, description: string): Metadata => {
  const url = new URL(path, site.origin);
  const title = label + ' · ' + site.brand;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: site.brand,
      title,
      description,
      url,
      images: [site.shareImage],
    },
  };
};
