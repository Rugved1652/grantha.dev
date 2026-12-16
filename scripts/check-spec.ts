import { labels } from '../lib/language-files';
import { settings } from '../lib/settings';
import { loadExamples, loadSpec } from '../lib/source';

for (const locale of settings.locales) {
  for (const { id, catalog } of await loadExamples(locale.code))
    console.log(
      'PREVIEW',
      locale.code,
      catalog.title,
      catalog.version,
      '→',
      '/specification/' + id
    );
}

for (const edition of settings.editions) {
  const { catalog, resources } = await loadSpec(edition);
  await labels(edition.locale.code);
  console.log(
    edition.prefix,
    catalog.title,
    catalog.version,
    '—',
    catalog.operations.length,
    'operations'
  );
  const primary =
    edition.version === settings.base.version && edition.locale === settings.base.locale;
  const canonical = (url: string) => (primary ? url.slice(edition.prefix.length) : url);
  for (const op of catalog.operations) console.log(op.method, op.path, '→', canonical(op.url));
  for (const item of resources.details)
    console.log(
      item.section === 'samples' ? 'SAMPLE' : item.badge,
      item.identifier,
      '→',
      canonical(item.url)
    );
}
