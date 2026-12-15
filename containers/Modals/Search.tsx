'use client';
import { useText } from '@/ui/components/Language';
import { site } from '@/grantha.config';
import { useSearchIndex } from '@/api/hooks/useSearchIndex';
import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { ArrowRight, FileText, Search as SearchIcon } from 'lucide-react';
import Link from 'next/link';
import { searchDocs, type SearchEntry } from '@/lib/search';
import { Modal } from '@/ui/components/Modal';
import { TextField } from '@/ui/components/TextInput';
import { Method } from '@/ui/components/Method';

export const Search = ({
  entries,
  indexUrl = site.search,
}: {
  entries: SearchEntry[];
  indexUrl?: string;
}) => {
  const t = useText();
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const { load, index } = useSearchIndex(indexUrl);
  const [visible, setVisible] = useState(false);
  const results = useMemo(
    () => (visible ? searchDocs(entries, index, query) : []),
    [entries, index, query, visible]
  );
  const changeVisibility = useCallback(
    (open: boolean) => {
      setVisible(open);
      if (open) {
        load();
        setActive(0);
        setQuery('');
      }
    },
    [load]
  );
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (visible || !document.querySelector('dialog[open]')) changeVisibility(!visible);
      }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [changeVisibility, visible]);
  return (
    <Modal open={visible} onOpenChange={changeVisibility}>
      <Modal.Trigger className="search" aria-keyshortcuts="Control+k Meta+k">
        <SearchIcon size={16} />
        <span>{t('Search docs...')}</span>
        <kbd aria-hidden="true">⌘ K</kbd>
      </Modal.Trigger>
      <Modal.Content className="searchDialog" aria-label={t('Search documentation')}>
        <div className="searchInput">
          <SearchIcon size={20} />
          <TextField
            type="search"
            value={query}
            placeholder={t('Search guides and endpoints...')}
            aria-label={t('Search guides and endpoints')}
            onChange={(next) => {
              list.current?.scrollTo(0, 0);
              setQuery(next);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === 'Escape') {
                // A nonempty type=search field otherwise consumes the first Escape.
                event.preventDefault();
                setVisible(false);
                return;
              }
              if (!results.length) return;
              const links = list.current?.querySelectorAll('a');
              if (event.key === 'Enter') {
                event.preventDefault();
                links?.[active]?.click();
                return;
              }
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                const next =
                  (active + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
                setActive(next);
                links?.[next]?.scrollIntoView({ block: 'nearest' });
              }
            }}
          />
          <Modal.Close
            className="searchClose"
            aria-label={t('Close search')}
            aria-keyshortcuts="Escape"
            title={t('Close search (Esc)')}
          >
            {t('Close')}
          </Modal.Close>
        </div>
        <div role="status" className="sr-only">
          {results.length
            ? t('{position} of {total}', { position: active + 1, total: results.length }) +
              ', ' +
              results[active]?.entry.title
            : t('No matching pages')}
        </div>
        <div className="results" ref={list}>
          {!results.length && <p>{t('No matching pages')}</p>}
          {results.map(({ entry, summary }, i) => (
            <Link
              prefetch={false}
              key={entry.url}
              href={entry.url}
              data-active={i === active}
              onClick={() => setVisible(false)}
              onMouseMove={() => setActive(i)}
            >
              {'method' in entry ? <Method method={entry.method} /> : <FileText size={17} />}
              <span>
                <span>{entry.title}</span>
                {'path' in entry && <code>{entry.path}</code>}
                {summary && <small>{summary}</small>}
              </span>
              <ArrowRight size={15} />
            </Link>
          ))}
        </div>
      </Modal.Content>
    </Modal>
  );
};
