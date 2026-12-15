'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useDeferredValue,
} from 'react';
import { ArrowRight, ChevronRight, Search, Braces, FileJson } from 'lucide-react';
import { Choice } from '@/ui/components/Choice';
import { TextField } from '@/ui/components/TextInput';
import { Copy } from '@/ui/components/Copy';
import { BodyViewer } from '@/ui/components/BodyViewer';
import { useText } from '@/ui/components/Language';
import { atPointer, localRefs, pointer, pointerKeys, specRows } from '@/lib/openapi/explorer';
import { object, str, type Node } from '@/lib/openapi/values';

const watchHash = (change: () => void) => {
  window.addEventListener('hashchange', change);
  return () => window.removeEventListener('hashchange', change);
};
const getHash = () => window.location.hash;
const initial = () => '#/info';

export const SpecExplorer = ({ source }: { source: string }) => {
  const t = useText();
  const listRef = useRef<HTMLElement>(null);
  const definitionRef = useRef<HTMLDivElement>(null);
  const doc: Node = useMemo(() => JSON.parse(source), [source]);
  const rows = useMemo(() => specRows(doc), [doc]);
  const sections = useMemo(() => [...new Set(rows.map((row) => row.section))], [rows]);
  const [query, setQuery] = useState('');
  const [section, setSection] = useState('');
  const filter = useDeferredValue(query).trim().toLowerCase();
  const terms = filter.split(/\s+/);
  const matches = rows.filter(
    (row) => (!section || section === row.section) && terms.every((term) => row.text.includes(term))
  );
  const hash = useSyncExternalStore(watchHash, getHash, initial) || initial();
  const keys = pointerKeys(hash);
  const root = hash === '#document';
  const selected = keys.length ? atPointer(doc, keys) : undefined;
  const isMatch = matches.some((row) => row.id === hash || hash.startsWith(row.id + '/'));
  const filtered = !!(section || filter);
  const active =
    filtered && !isMatch
      ? matches[0]?.id
      : root
        ? '#document'
        : selected !== undefined
          ? hash
          : initial();
  // Scroll only the definitions list on a deep link. Moving the whole page
  // while a reader types in the filter would push the search box off screen.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector('a[aria-current]');
    if (!list || !current) return;
    const box = list.getBoundingClientRect();
    const row = current.getBoundingClientRect();
    if (row.top < box.top || row.bottom > box.bottom) {
      list.scrollTop += row.top - box.top - (box.height - row.height) / 2;
    }
  }, [active, section, filter]);

  const path = active ? pointerKeys(active) : [];
  const value = active === '#document' ? doc : active ? atPointer(doc, path) : undefined;
  // A numeric JSON Pointer identifies an array member, not a useful page
  // title. Keep the index in the breadcrumb and show the human-facing name.
  const key = path.at(-1);
  const member =
    key && Array.isArray(atPointer(doc, path.slice(0, -1))) ? object(value) : undefined;
  const heading = member ? str(member.title) || str(member.name) || str(member.label) || key : key;
  const json = JSON.stringify(value, null, 2);
  const links = localRefs(value, doc);
  const clear = () => {
    setSection('');
    setQuery('');
  };

  return (
    <section className="specExplorer" aria-label={t('OpenAPI explorer')}>
      <div className="filterEndpoints">
        <label>
          <Search size={16} aria-hidden="true" />
          <TextField
            type="search"
            aria-label={t('Search specification')}
            placeholder={t('Search names, fields and values…')}
            value={query}
            onChange={setQuery}
          />
        </label>
        <Choice
          variant="compact"
          label={t('Specification section')}
          value={section}
          onChange={setSection}
          options={[
            { value: '', label: t('All sections') },
            ...sections.map((key) => ({ value: key, label: t(key) })),
          ]}
        />
      </div>
      <div className="specGrid">
        <nav ref={listRef} aria-label={t('Definitions')} className="specList">
          <div className="specCount" role="status">
            {t('{count} definitions', { count: matches.length })}
          </div>
          <a
            href="#document"
            onClick={clear}
            aria-current={active === '#document' ? 'location' : undefined}
          >
            <FileJson size={15} />
            {t('Full document')}
          </a>
          {sections.map((category) => {
            const items = matches.filter((row) => row.section === category);
            if (!items.length) return null;
            return (
              <div key={category} className="specGroup">
                <h2>{t(category)}</h2>
                {items.map((row) => (
                  <a
                    href={row.id}
                    key={row.id}
                    aria-current={
                      active === row.id || active?.startsWith(row.id + '/') ? 'location' : undefined
                    }
                  >
                    <span>{row.name}</span>
                    <ChevronRight size={14} />
                  </a>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="definition" ref={definitionRef}>
          {active && json ? (
            <>
              <div className="definitionHead">
                <div>
                  <Braces size={16} />
                  <h2>{heading ?? t('Full document')}</h2>
                </div>
                <Copy label="Copy JSON" text="Copy JSON" value={json} />
              </div>
              {path.length > 0 && (
                <nav className="specPath" aria-label={t('JSON Pointer')}>
                  {path.map((key, index) => (
                    <a key={index} href={pointer(...path.slice(0, index + 1))} onClick={clear}>
                      <span>/</span>
                      {key || '""'}
                    </a>
                  ))}
                  <Copy label="Copy JSON Pointer" value={active} />
                </nav>
              )}
              <div className="playground">
                <div className="panel">
                  <BodyViewer key={active} raw={json} fileName="openapi" />
                </div>
              </div>
              {links.length > 0 && (
                <div className="relatedDefinitions">
                  <h3>{t('Referenced definitions')}</h3>
                  {links.map((link) => (
                    <a
                      key={link}
                      href={link}
                      onClick={(event) => {
                        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
                          return;
                        clear();
                        definitionRef.current?.scrollIntoView({ block: 'start' });
                      }}
                    >
                      {link}
                      <ArrowRight size={14} />
                    </a>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="emptySpec">
              <Search size={23} />
              <p>{t('No definitions found.')}</p>
              <button type="button" onClick={clear}>
                {t('Clear filters')}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
