import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import createMDX from '@next/mdx';
import { documentation } from './grantha.config.ts';
import { selectSpec } from './lib/openapi/location.mjs';

// Next loads plugins by filename. Include the file digest in the serializable
// loader options so incremental builds also invalidate previously compiled MDX.
const contentPlugin = (name) => {
  const path = join(import.meta.dirname, 'lib/content', name);
  const revision = createHash('sha256').update(readFileSync(path)).digest('hex');
  return [path, { revision }];
};

const collectionLoader = join(import.meta.dirname, 'lib/content/loader.mjs');
const withMDX = createMDX({
  options: {
    remarkPlugins: ['remark-frontmatter', 'remark-gfm', contentPlugin('remark.mjs')],
    rehypePlugins: [contentPlugin('highlight.mjs')],
  },
});
const { demo } = selectSpec(documentation.versions);
// Honor existing deployment settings so a renamed site keeps its request policy.
const mode =
  process.env.GRANTHA_PLAYGROUND_MODE ??
  process.env.LIPI_PLAYGROUND_MODE ??
  process.env.ATLAS_PLAYGROUND_MODE ??
  'live';
if (!['live', 'read-only', 'preview'].includes(mode))
  throw Error('GRANTHA_PLAYGROUND_MODE must be live, read-only or preview.');
const staticSite =
  (process.env.GRANTHA_STATIC ?? process.env.LIPI_STATIC ?? process.env.ATLAS_STATIC) === '1';
if (staticSite && demo)
  throw Error(
    'Import an OpenAPI document before static export. The example API requires Next.js route handlers.'
  );

// Turbopack needs its own polling setting when the development environment
// opts into a numeric Watchpack interval (for example on shared filesystems).
const pollIntervalMs = Number(process.env.WATCHPACK_POLLING);
export default withMDX({
  reactStrictMode: true,
  ...(process.env.NODE_ENV === 'development' &&
    Number.isSafeInteger(pollIntervalMs) &&
    pollIntervalMs > 0 && { watchOptions: { pollIntervalMs } }),
  turbopack: {
    root: import.meta.dirname,
    rules: { '*.grantha': { loaders: [collectionLoader], as: '*.js' } },
  },
  webpack: (config) => {
    config.module.rules.push({ test: /\.grantha$/, use: [collectionLoader] });
    return config;
  },
  poweredByHeader: false,
  // The MCP server reads the public contracts at runtime. Trace the exact
  // two examples so a host that packages individual functions keeps them.
  ...(demo && {
    outputFileTracingIncludes: {
      '/sandbox/**': ['./examples/grantha.yaml', './examples/grantha-v2.yaml'],
    },
  }),
  devIndicators: false,
  // Webpack uses pageExtensions to select React's server runtime for MDX.
  // Only the built-in demo registers the .mjs sandbox route.
  pageExtensions: ['ts', 'tsx', 'js', 'jsx', 'mdx', ...(demo ? ['mjs'] : [])],
  ...(staticSite
    ? { output: 'export', trailingSlash: true }
    : {
        headers: async () => [
          {
            source: '/:path*',
            headers: [
              { key: 'X-Content-Type-Options', value: 'nosniff' },
              { key: 'Referrer-Policy', value: 'no-referrer' },
              { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
            ],
          },
        ],
      }),
  env: { GRANTHA_DEMO: String(demo), GRANTHA_PLAYGROUND_MODE: mode },
  serverExternalPackages: [
    '@apidevtools/json-schema-ref-parser',
    '@seriousme/openapi-schema-validator',
  ],
});
