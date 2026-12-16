import type { DocumentationConfig } from './Types/documentation.types';

// The docs site is bilingual. Generated projects choose their own languages.
export const documentation: DocumentationConfig = {
  i18n: { defaultLocale: 'en', locales: ['en', 'hi'] },
};

// Each landing guide links to its detailed articles. Keep these pages in
// search and in the current edition without listing every article in the sidebar.
const guideSections = {
  introduction: ['authentication', 'pagination', 'errors', 'events', 'changelog'],
  quickstart: [
    'openapi',
    'writing-mdx',
    'customize',
    'integrations',
    'versions',
    'localization',
    'deployment',
  ],
};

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
    { label: 'Documentation', href: '/guides/introduction' },
    { label: 'API playground', href: '/reference' },
    { label: 'OpenAPI explorer', href: '/specification' },
    { label: 'Pricing', href: productPages.pricing },
  ],
  docs: [
    { label: 'Guides', href: '/guides' },
    { label: 'Example API', href: '/reference' },
    { label: 'OpenAPI explorer', href: '/specification' },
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
  // The website's /specification/[example] route hosts these preview-only documents.
  explorerExamples: {
    orders: 'examples/explorer/orders.yaml',
    weather: 'examples/explorer/weather.yaml',
  },
  standalonePages: Object.values(productPages),
  feedback: productPages.feedback,
  guideSections,
  guideOrder: Object.keys(guideSections),
  // Only allow live MCP requests to explicitly listed URLs from x-mcp.servers.
  mcpPlaygroundServers: [] as string[],
  search: '/search.json',
  download: '/openapi.json',
  reference: '/reference',
  guides: '/guides',
};

export const sourceHref = site.repository || '#open-source';
export const installCommand = 'npx create-grantha@latest';

export const brandFor = (title: string) => site.brand || title.replace(/\s+API$/i, '');
