import type { DocumentationConfig } from './Types/documentation.types';

// The docs site is bilingual. Generated projects choose their own languages.
export const documentation: DocumentationConfig = {
  i18n: { defaultLocale: 'en', locales: ['en', 'hi'] },
};

const sampleGuides = [
  'introduction',
  'authentication',
  'events',
  'pagination',
  'errors',
  'changelog',
];

export const productPages = {
  how: '/how-it-works',
  pricing: '/pricing',
  feedback: '/feedback',
  privacy: '/privacy',
};

// Reorder, rename or remove links here. Built-in resources without data are hidden.
export const navigation = {
  website: [
    { label: 'How it works', href: productPages.how },
    { label: 'Documentation', href: '/guides/quickstart' },
    { label: 'API playground', href: '/reference' },
    { label: 'Pricing', href: productPages.pricing },
  ],
  docs: [
    { label: 'Guides', href: '/guides' },
    { label: 'API Reference', href: '/reference' },
    // { label: 'SDKs', href: '/sdks' },
  ],
};

export const site = {
  origin: 'https://grantha.dev',
  brand: 'Grantha.dev',
  shareImage: {
    url: '/opengraph-image',
    width: 1200,
    height: 630,
    alt: 'Grantha.dev — Create API docs with a live playground. OpenAPI, MDX and Next.js.',
  },
  repository: 'https://github.com/Rugved1652/grantha.dev',
  customHome: true,
  standalonePages: Object.values(productPages),
  feedback: productPages.feedback,
  sampleGuides,
  guideOrder: [
    'quickstart',
    'openapi',
    'integrations',
    'writing-mdx',
    'customize',
    'versions',
    'localization',
    'deployment',
    ...sampleGuides,
  ],
  search: '/search.json',
  download: '/openapi.json',
  reference: '/reference',
  guides: '/guides',
};

export const sourceHref = site.repository || '#open-source';
export const installCommand = 'npx create-grantha@latest';

export const brandFor = (title: string) => site.brand || title.replace(/\s+API$/i, '');
