import { readFile } from 'node:fs/promises';
import type { Metadata } from 'next';
import { site } from '@/grantha.config';
import Home, { grantha } from '@/content/home/index.mdx';
import { loadCatalog } from '@/lib/source';
import { Guide } from '@/containers/Sections/Guide';
import { productComponents } from '@/website/Product';
import '@/website/product.css';

export const generateMetadata = (): Metadata => {
  const { title, description } = grantha;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: site.origin },
    openGraph: {
      type: 'website',
      siteName: site.brand,
      title,
      description,
      url: site.origin,
      images: [site.shareImage],
    },
  };
};

const HomePage = async () => {
  const [catalog, license] = await Promise.all([loadCatalog(), readFile('LICENSE', 'utf8')]);
  return (
    <Guide
      className="product"
      catalog={catalog}
      content={Home}
      components={productComponents(catalog, license)}
    />
  );
};
export default HomePage;
