import type { DocumentModule } from '@/Types/content.types';
import type { Edition } from '@/Types/documentation.types';
import type { Editions } from '../editions';
import { isVersionFolder } from '../openapi/location.mjs';

type Files = [string, DocumentModule][];
interface Variant {
  path: string;
  doc: DocumentModule;
  language: string;
}

// Keep the URL slug independent of source directory, version and language.
export const selectDocuments = (
  files: Files,
  edition: Edition,
  config: Editions,
  home = false
): Files => {
  const layers = new Map<string, Map<number, Variant>>();
  const versions = new Set(config.versions.map((item) => item.id));
  const isVersion = (part: string) => versions.has(part) || isVersionFolder(part);
  const codes = new Set(config.locales.map((item) => item.code));
  const fallback = config.fallback.code;
  for (const [file, doc] of files) {
    const parts = file.slice(0, -4).split('/');
    let version = '';
    let code = '';
    if (parts.length > 1 && isVersion(parts[0])) version = parts.shift() ?? '';
    if ((parts.length > 1 || home) && codes.has(parts[0])) code = parts.shift() ?? '';
    if (!version && parts.length > 1 && isVersion(parts[0])) version = parts.shift() ?? '';
    if (version && version !== edition.version.id) continue;
    if (code && code !== edition.locale.code && code !== fallback) continue;

    // Never substitute instructions for another version. Inside each version,
    // choose the exact language, then the fallback language, then shared MDX.
    const rank = (version ? 3 : 0) + (code ? (code === edition.locale.code ? 2 : 1) : 0);
    const path = parts.join('/') || 'index';
    const key = path === 'operations/index' ? path : path.replace(/(^|\/)index$/, '');
    const variants = layers.get(key) ?? new Map<number, Variant>();
    if (variants.has(rank))
      throw Error(
        'Duplicate MDX route for ' + edition.locale.code + '/' + edition.version.id + ': ' + file
      );
    variants.set(rank, { path: path + '.mdx', doc, language: code || fallback });
    layers.set(key, variants);
  }
  return [...layers.values()].map((variants) => {
    const order = [...variants].sort(([a], [b]) => b - a).map(([, variant]) => variant);
    const { path, doc, language } = order[0];
    const icon = order.find((item) => item.doc.grantha.icon)?.doc.grantha.icon;
    const iconLabel = order.at(-1)?.doc.grantha.title;
    return [path, { default: doc.default, grantha: { ...doc.grantha, language, icon, iconLabel } }];
  });
};
