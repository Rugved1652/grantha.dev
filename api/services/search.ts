export const fetchIndex = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw Error('Search index unavailable.');
  const data: unknown = await response.json();
  if (!data || typeof data !== 'object') throw Error('Invalid search index.');
  const entries = new Map<string, string>();
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') entries.set(key, value);
  }
  return entries;
};
