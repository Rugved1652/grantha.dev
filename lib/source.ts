import { cache } from 'react';
import type { Edition } from '@/Types/documentation.types';
import { readResources } from './openapi/resources';
import { readSpec } from './openapi/catalog';
import { settings } from './settings';
import { apiTranslations } from './language-files';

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
