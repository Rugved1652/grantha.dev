import { useText } from '@/ui/components/Language';
import { TextField } from '@/ui/components/TextInput';
import { Button } from '@/ui/components/Button';
import { useState, useMemo, useRef, useEffect, Fragment } from 'react';
import { ChevronUp, ChevronDown, Download, Search, WrapText, X } from 'lucide-react';
import { jsonPreview } from '@/lib/json-preview';
import { CodeBlock } from './CodeBlock';
import { JsonTree } from './JsonTree';

import { saveFile } from '@/lib/download';

const matchesFor = (text: string, search: string) => {
  if (!search) return [];
  const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  const matches: number[] = [];
  for (const match of text.matchAll(pattern)) {
    matches.push(match.index);
    if (matches.length >= 501) break;
  }
  return matches;
};

const Find = ({ text, wrap, close }: { text: string; wrap: boolean; close: () => void }) => {
  const t = useText();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const selected = useRef<HTMLElement>(null);
  const matches = useMemo(() => matchesFor(text, query), [text, query]);
  const count = Math.min(500, matches.length);
  const current = count ? index % count : 0;
  const move = (step: number) => {
    if (count) setIndex((current + count + step) % count);
  };
  useEffect(() => {
    field.current?.focus();
  }, []);
  useEffect(() => {
    selected.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [current, query]);
  return (
    <>
      <div className="bodyFind">
        <TextField
          ref={field}
          type="search"
          aria-label={t('Find in body')}
          placeholder={t('Find in body')}
          value={query}
          onChange={(next) => {
            setQuery(next);
            setIndex(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              move(event.shiftKey ? -1 : 1);
            }
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              close();
            }
          }}
        />
        <span role="status">
          {count ? current + 1 : 0}/{count}
          {matches.length > 500 ? '+' : ''}
        </span>
        <Button
          variant="plain"
          type="button"
          disabled={!count}
          aria-label={t('Previous match')}
          onClick={() => move(-1)}
        >
          <ChevronUp size={14} />
        </Button>
        <Button
          variant="plain"
          type="button"
          disabled={!count}
          aria-label={t('Next match')}
          onClick={() => move(1)}
        >
          <ChevronDown size={14} />
        </Button>
        <Button variant="plain" type="button" aria-label={t('Close find')} onClick={close}>
          <X size={14} />
        </Button>
      </div>
      <pre className="codeBlock" data-wrap={wrap} tabIndex={0}>
        {matches.slice(0, count).map((start, i) => (
          <Fragment key={start}>
            {text.slice(i ? matches[i - 1] + query.length : 0, start)}
            <mark data-current={current === i} ref={i === current ? selected : undefined}>
              {text.slice(start, start + query.length)}
            </mark>
          </Fragment>
        ))}
        {text.slice(count ? matches[count - 1] + query.length : 0)}
      </pre>
    </>
  );
};

export const BodyViewer = ({
  raw,
  fileName = 'response',
  defaultWrap = false,
}: {
  raw: string;
  fileName?: string;
  defaultWrap?: boolean;
}) => {
  const t = useText();
  const [mode, setMode] = useState('Pretty');
  const [find, setFind] = useState(false);
  const [wrap, setWrap] = useState(defaultWrap);
  const { pretty, root, error } = useMemo(() => jsonPreview(raw), [raw]);
  const active = pretty ? mode : 'Raw';
  const text = active === 'Raw' ? raw : (pretty ?? raw);
  const tree = active === 'Tree' && root;
  const modes = pretty
    ? ['Pretty', 'Raw', ...(['array', 'object'].includes(root?.type ?? '') ? ['Tree'] : [])]
    : ['Raw'];
  return (
    <>
      <div className="viewerBar">
        {modes.map((item) => (
          <Button
            variant="plain"
            type="button"
            key={item}
            aria-pressed={active === item}
            onClick={() => {
              setMode(item);
              setFind(false);
            }}
          >
            {t(item)}
          </Button>
        ))}
        <div>
          {!tree && (
            <Button
              variant="plain"
              type="button"
              aria-label={t('Wrap lines')}
              title={t('Wrap lines')}
              aria-pressed={wrap}
              onClick={() => setWrap(!wrap)}
            >
              <WrapText size={15} />
            </Button>
          )}
          <Button
            variant="plain"
            type="button"
            aria-label={t('Search body')}
            title={t('Search body')}
            aria-pressed={find}
            onClick={() => {
              if (tree) setMode('Pretty');
              setFind(!find);
            }}
          >
            <Search size={15} />
          </Button>
          <Button
            variant="plain"
            type="button"
            aria-label={t('Download body')}
            title={t('Download body')}
            onClick={() => saveFile(fileName + (error ? '.txt' : '.json'), raw)}
          >
            <Download size={15} />
          </Button>
        </div>
      </div>
      {tree ? (
        <JsonTree raw={raw} root={tree} />
      ) : find ? (
        <Find text={text} wrap={wrap} close={() => setFind(false)} />
      ) : (
        <CodeBlock value={text} wrap={wrap} />
      )}
    </>
  );
};
