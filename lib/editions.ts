import type {
  DocumentationConfig,
  Edition,
  EditionParams,
  Locale,
  Version,
  VersionOption,
} from '@/Types/documentation.types';
import { validVersion } from './openapi/location.mjs';
import type { selectSpec } from './openapi/location.mjs';

const english = { defaultLocale: 'en', locales: ['en'] };
export const sampleLocales = ['en', 'hi'] as const;
const rtl = new Set(['Arab', 'Hebr', 'Thaa', 'Syrc', 'Nkoo', 'Adlm', 'Rohg', 'Mand', 'Samr']);

const localeInfo = (item: NonNullable<DocumentationConfig['i18n']>['locales'][number]): Locale => {
  const { code, label, dir } = typeof item === 'string' ? { code: item } : item;
  if (!/^[a-zA-Z]{2,8}(-[a-zA-Z0-9]{1,8})*$/.test(code))
    throw Error('Use a language tag such as en, hi or pt-BR.');
  const locale = new Intl.Locale(code);
  const native = new Intl.DisplayNames([code], { type: 'language' }).of(code);
  return {
    code,
    label: label?.trim() || native || code,
    dir: dir ?? (rtl.has(locale.maximize().script ?? '') ? 'rtl' : 'ltr'),
  };
};

const unique = (keys: string[], message: string) => {
  if (new Set(keys.map((key) => key.toLowerCase())).size !== keys.length)
    throw Error('Duplicate ' + message + '.');
};

export const createEditions = (
  config: DocumentationConfig,
  selection: ReturnType<typeof selectSpec>
) => {
  const i18n: NonNullable<DocumentationConfig['i18n']> =
    config.i18n ?? (selection.demo ? { defaultLocale: 'en', locales: sampleLocales } : english);
  const locales = i18n.locales.map(localeInfo);
  unique(
    locales.map(({ code }) => Intl.getCanonicalLocales(code)[0]),
    'documentation locale'
  );
  const primary = locales.find(({ code }) => code === i18n.defaultLocale);
  const fallback = locales.find(({ code }) => code === (i18n.fallbackLocale ?? i18n.defaultLocale));
  if (!primary || !fallback)
    throw Error('Both defaultLocale and fallbackLocale must be in i18n.locales.');
  const items: readonly (VersionOption & { spec: string })[] = selection.items.length
    ? selection.items
    : [{ id: 'latest', spec: selection.file }];
  const versions: Version[] = items.map((item) => {
    if (!validVersion(item.id)) throw Error('Invalid version ID.');
    if ((item.latest && item.deprecated) || (item.deprecated && item.preview))
      throw Error('A deprecated version cannot be latest or preview.');
    return { ...item, label: item.label?.trim() || item.id };
  });
  unique(
    versions.map(({ id }) => id),
    'API version'
  );
  if (versions.some((item) => locales.some((locale) => locale.code === item.id)))
    throw Error(
      'Choose different IDs for API versions and languages to keep MDX paths unambiguous.'
    );
  if (versions.filter(({ latest }) => latest).length > 1)
    throw Error('Only one API version may be marked latest.');
  const active = versions.find(({ id }) => id === (selection.active || 'latest'));
  if (!active) throw Error('Unknown default API version.');
  const base: Edition = { version: active, locale: primary, prefix: '' };
  const editions: Edition[] = locales.flatMap((locale) =>
    versions.map((version) => ({
      locale,
      version,
      prefix: '/' + locale.code + '/' + version.id,
    }))
  );
  const find = ({ locale, version }: EditionParams) =>
    editions.find((item) => item.locale.code === locale && item.version.id === version);
  const params = editions.map(({ locale, version }) => ({
    locale: locale.code,
    version: version.id,
  }));
  return { base, versions, locales, fallback, editions, find, params, demo: selection.demo };
};

export type Editions = ReturnType<typeof createEditions>;
