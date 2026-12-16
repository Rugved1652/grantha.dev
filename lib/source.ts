import { cache } from 'react';
import { site } from '@/grantha.config';
import type { Edition } from '@/Types/documentation.types';
import { readResources } from './openapi/resources';
import { object } from './openapi/values';
import { readSpec } from './openapi/catalog';
import { settings } from './settings';
import { apiTranslations, exampleTranslations } from './language-files';

// Only configured files are eligible for comparison. Never interpret a URL
// segment as a filesystem path or apply the live API's overlays to another spec.
const comparisons = 'explorerExamples' in site ? object(site.explorerExamples) : {};
export const explorerExamples = Object.entries(comparisons).map(([id, file]) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw Error('Invalid explorer example ID: ' + id);
  if (typeof file !== 'string' || !file.trim()) throw Error('Expected an OpenAPI file for ' + id);
  return { id, file };
});

export const loadExamples = cache(async (locale: string) =>
  Promise.all(
    explorerExamples.map(async ({ id, file }) => ({
      id,
      ...(await readSpec(file, locale, await exampleTranslations(file, locale))),
    }))
  )
);

export const loadSpec = cache(async (edition: Edition = settings.base) => {
  const { version, locale, prefix } = edition;
  const spec = await readSpec(version.spec, locale.code, await apiTranslations(edition));
  const resources = readResources(spec.document, spec.catalog, prefix);
  if (!prefix) return { ...spec, resources };
  const operations = spec.catalog.operations.map((op) => ({ ...op, url: prefix + op.url }));
  return { resources, document: spec.document, catalog: { ...spec.catalog, operations } };
});

export const loadCatalog = cache(
  async (edition: Edition = settings.base) => (await loadSpec(edition)).catalog
);
