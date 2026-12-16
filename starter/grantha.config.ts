import type { DocumentationConfig } from '@/Types/documentation.types';

// Use content/openapi/v1.yaml + v2.yaml for separate APIs, or put MDX in
// content/docs/v1/ and v2/ to share one spec. See README.md for translations.
export const documentation: DocumentationConfig = {};

// Change labels, reorder links or add your own local or HTTPS destinations.
// Grantha hides links to built-in resource pages when your spec omits them.
export const navigation = {
  docs: [
    { label: 'Guides', href: '/guides' },
    { label: 'API Reference', href: '/reference' },
    { label: 'OpenAPI explorer', href: '/specification' },
  ],
};

export const site = {
  origin: '', // Set your public URL for canonical links, translations and the sitemap.
  shareImage: '', // Optional URL or path to a public share image.
  brand: '', // Defaults to the OpenAPI title without a trailing "API".
  customHome: false,
  standalonePages: [] as string[],
  feedback: '', // Optional link to your own feedback form.
  // Optionally group detail pages under a guide, e.g. { introduction: ['errors'] }.
  guideSections: {},
  guideOrder: ['introduction', 'authentication', 'events', 'pagination', 'errors'],
  // Opt in to live MCP requests with exact HTTPS URLs or same-origin paths from x-mcp.servers.
  mcpPlaygroundServers: [] as string[],
  search: '/search.json',
  download: '/openapi.json',
  reference: '/reference',
  guides: '/guides',
};

export const brandFor = (title: string) => site.brand || title.replace(/\s+API$/i, '');
