import type { Entry, NavigationEndpoint } from '@/Types/openapi.types';

export type SearchEntry = Entry | NavigationEndpoint;

const maxResults = 50;
const excerptLength = 100;
const contextBeforeMatch = 34;

// Preserve API punctuation, but match words at the start of a token. For example,
// "rate" should find "rate-limited" without also finding "generate".
const position = (text: string, word: string) => {
  let offset = text.indexOf(word);
  while (offset > 0 && /[\p{L}\p{N}]/u.test(text[offset - 1]) && /[\p{L}\p{N}]/u.test(word[0])) {
    offset = text.indexOf(word, offset + 1);
  }
  return offset;
};

const excerpt = (text: string, at: number) => {
  const previous = text.slice(Math.max(0, at - contextBeforeMatch), at);
  const prefix = at <= contextBeforeMatch ? previous : previous.replace(/^\S*\s*/, '');
  const start = at - prefix.length;
  const limit = start + excerptLength;
  const space = text.lastIndexOf(' ', limit);
  const end = text.length > limit && space > at ? space : limit;
  const phrase = text
    .slice(start, end)
    .trim()
    .replace(/\s+([,.!?])/g, '$1');
  return (start ? '… ' : '') + phrase + (end < text.length ? '…' : '');
};

export const searchDocs = (
  entries: SearchEntry[],
  index: ReadonlyMap<string, string>,
  query: string
) => {
  const phrase = query.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!phrase) return entries.slice(0, maxResults).map((entry) => ({ entry, summary: '' }));
  const words = phrase.split(' ');
  const matches = [];
  for (const entry of entries) {
    const title = entry.title.toLowerCase();
    const keywords =
      'method' in entry
        ? [
            entry.method,
            entry.path,
            entry.group,
            entry.groupLabel,
            entry.id,
            entry.id.replace(/([a-z0-9])([A-Z])/g, '$1 $2'),
          ]
            .join(' ')
            .toLowerCase()
        : '';
    const remaining = words.filter(
      (word) => position(title, word) < 0 && position(keywords, word) < 0
    );
    if (!remaining.length) {
      const rank = title === phrase ? 0 : title.startsWith(phrase) ? 1 : 2;
      matches.push({ entry, summary: '', rank });
      continue;
    }
    const text = index.get(entry.url) ?? ('description' in entry ? entry.description : '');
    const content = text.toLowerCase();
    const hits = remaining.map((word) => position(content, word));
    if (hits.includes(-1)) continue;
    const exact = position(content, phrase);
    matches.push({
      entry,
      summary: excerpt(text, exact < 0 ? hits[0] : exact),
      rank: exact < 0 ? 4 : 3,
    });
  }
  return matches.sort((a, b) => a.rank - b.rank).slice(0, maxResults);
};
