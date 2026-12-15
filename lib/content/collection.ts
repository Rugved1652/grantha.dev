import type { DocumentModule } from '@/Types/content.types';

export const createGuideIndex = (
  files: Iterable<[string, DocumentModule]>,
  baseUrl: string,
  guideOrder: readonly string[],
  locale = 'en'
) => {
  const pages = new Map<string, DocumentModule & { index: number }>();
  const notes = new Map<string, DocumentModule>();
  const sources = new Map<string, string>();
  const articles = [];
  const order = new Map(guideOrder.map((key, i) => [key, i]));
  const rank = (key: string) => (key === '' ? -1 : (order.get(key) ?? guideOrder.length));

  for (const [path, doc] of files) {
    const slugs = path.replace(/\.mdx$/, '').split('/');
    const isNote = slugs[0] === 'operations' && slugs.length > 1;
    // An operation can itself be named "index".
    if (slugs.at(-1) === 'index' && (!isNote || slugs.length > 2)) slugs.pop();
    const key = slugs.join('/');
    const encoded = slugs.map(encodeURIComponent).join('/');
    // Next can pass encoded segments to the page and decoded segments to
    // generateMetadata. Index both spellings and reject ambiguous filenames.
    for (const alias of new Set([key, encoded])) {
      const previous = sources.get(alias);
      if (previous)
        throw Error('Duplicate MDX route in content/docs: ' + previous + ' and ' + path);
      sources.set(alias, path);
    }
    if (isNote) {
      notes.set(slugs.slice(1).join('/'), doc);
      continue;
    }
    const { title, description } = doc.grantha;
    const url = encoded ? baseUrl + '/' + encoded : baseUrl;
    articles.push({
      key,
      encoded,
      doc,
      nav: {
        title,
        description,
        url,
        slugs,
        icon: doc.grantha.icon ?? slugs.at(-1) ?? doc.grantha.iconLabel ?? title,
        iconLabel: doc.grantha.iconLabel,
      },
    });
  }

  articles.sort(
    (a, b) =>
      rank(a.key) - rank(b.key) ||
      a.nav.title.localeCompare(b.nav.title, locale) ||
      a.nav.url.localeCompare(b.nav.url, locale)
  );
  const guides = articles.map(({ key, encoded, doc, nav }, index) => {
    const page = { default: doc.default, grantha: doc.grantha, index };
    pages.set(key, page);
    pages.set(encoded, page);
    return nav;
  });
  return {
    guides,
    guideFor: (slugs: string[]) => pages.get(slugs.join('/')),
    notesFor: (operationSlug: string) => notes.get(operationSlug),
  };
};
