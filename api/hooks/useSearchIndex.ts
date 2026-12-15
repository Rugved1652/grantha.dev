import { useCallback, useRef, useState } from 'react';
import { fetchIndex } from '@/api/services/search';

export const useSearchIndex = (url: string) => {
  const [index, setIndex] = useState(new Map<string, string>());
  const requested = useRef(false);
  const load = useCallback(() => {
    if (requested.current) return;
    requested.current = true;
    // Titles and paths remain searchable offline even if loading full text fails.
    void fetchIndex(url)
      .then(setIndex)
      .catch(() => {
        requested.current = false;
      });
  }, [url]);
  return { load, index };
};
