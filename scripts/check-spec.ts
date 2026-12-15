import { labels } from '../lib/language-files';
import { settings } from '../lib/settings';
import { loadCatalog } from '../lib/source';

for (const edition of settings.editions) {
  const catalog = await loadCatalog(edition);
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
  for (const op of catalog.operations) {
    const canonical = primary ? op.url.slice(edition.prefix.length) : op.url;
    console.log(op.method, op.path, '→', canonical);
  }
}
