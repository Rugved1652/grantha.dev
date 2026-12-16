'use client';

import { type ReactNode, useLayoutEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowUp,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Braces,
  Cable,
  ChevronLeft,
  ChevronRight,
  CodeXml,
  KeyRound,
  Layers,
  Radio,
  ScanLine,
  Tags,
  Webhook,
} from 'lucide-react';
import type { Translate } from '@/lib/languages';
import type { PreviewItem } from '@/lib/openapi/previews';
import { atPointer, pointerKeys, previewHash } from '@/lib/openapi/explorer';
import { object, type Node } from '@/lib/openapi/values';
import { useText } from '@/ui/components/Language';
import { Choice } from '@/ui/components/Choice';
import { SpecSource } from './SpecSource';
import { previewParts } from './SpecPreviewParts';

const categories = {
  api: ['API', Braces, 'Open endpoint'],
  mcp: ['MCP', Cable, 'Open MCP'],
  websockets: ['WebSockets', Radio, 'Open channel'],
  webhooks: ['Webhooks', Webhook, 'Open reference'],
  sdks: ['SDKs', CodeXml, 'Open SDKs'],
  auth: ['Auth', KeyRound, 'Open endpoint'],
  schemas: ['Schemas', Layers, 'Open endpoint'],
  tags: ['Tags', Tags, 'Open reference'],
  overview: ['Overview', BookOpen, 'Open reference'],
} as const;

const itemDetail = (item: PreviewItem, t: Translate) => {
  if ('operation' in item) return item.operation.method + ' ' + item.operation.path;
  if ('section' in item)
    return t(
      {
        server: 'Server details',
        tools: 'Tools',
        prompts: 'Prompts',
        resources: 'Resources',
        tags: 'Tags',
        servers: 'Servers',
        info: 'Overview',
      }[item.section]
    );
  if ('sdk' in item) return item.sdk.language;
};

const revealField = (panel: HTMLElement | null) => {
  const line = panel?.querySelector<HTMLElement>('[data-example]');
  const target = line ?? panel?.querySelector<HTMLElement>('[data-lit="true"]');
  if (!panel || !target) return;
  const box = panel.getBoundingClientRect();
  const rect = target.getBoundingClientRect();
  if (line || rect.top < box.top || rect.bottom > box.bottom) {
    panel.scrollTop += rect.top - box.top - 14;
  }
};

const jump = (panel: HTMLElement | null) => {
  panel?.parentElement?.scrollIntoView({ block: 'center' });
  panel?.focus({ preventScroll: true });
};

const PreviewPair = ({
  children,
  endpoint,
  compare,
  item,
  doc,
  selected,
  example,
}: {
  children: ReactNode;
  endpoint?: ReactNode;
  compare: boolean;
  example: string;
  item: PreviewItem;
  doc: Node;
  selected: string;
}) => {
  const t = useText();
  const source = useRef<HTMLPreElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const pointer = item.source ?? item.id;
  const raw = atPointer(doc, pointerKeys(pointer));
  const node = useMemo(() => object(raw), [raw]);
  const json = useMemo(() => JSON.stringify(raw, null, 2), [raw]);
  const parts = useMemo(
    () => previewParts(item, doc, node, t, example),
    [item, doc, node, t, example]
  );
  const initial = Object.hasOwn(node, parts[0].field) ? parts[0].field : '';
  const targets = new Set(parts.map((part) => part.field).filter(Boolean));
  const active = targets.has(selected) && Object.hasOwn(node, selected) ? selected : initial;
  const message =
    item.kind === 'websockets' &&
    active === 'messages' &&
    item.channel.messages.find((entry) => String(entry.sourceIndex) === example);
  const href = message && item.href ? item.href + '#message-' + message.sourceIndex : item.href;

  // A field can expand folded JSON. Measure both panels after it has rendered.
  useLayoutEffect(() => {
    if (!active) return;
    revealField(source.current);
    revealField(output.current);
    // On short desktop screens the last lines can fit inside their panel but
    // still be below the browser window. Keep stacked panels independent.
    const code = source.current;
    const view = output.current;
    if (selected !== active || !code || !view) return;
    if (code.getBoundingClientRect().bottom > view.getBoundingClientRect().top) {
      view.parentElement?.scrollIntoView({ block: 'nearest' });
    }
  }, [active, selected, example, item.id]);

  const trace = (field: string, from: 'json' | 'docs') => {
    // Keep the comparison shareable without adding an entry per highlighted key.
    window.location.replace(previewHash(item.id, field, field === active ? example : ''));
    const panel = from === 'json' ? output.current : source.current;
    if (!panel) return;
    if (field === active) revealField(panel);
    const box = panel.getBoundingClientRect();
    if (box.bottom < 124 || box.top > window.innerHeight - 100) jump(panel);
  };
  const label = categories[item.kind][2];
  const live = endpoint && !compare;
  const matched = active && parts.find((part) => part.field === active);
  return (
    <>
      <div className="previewPick">
        {children}
        {endpoint && (
          <a className="renderToggle" href={previewHash(item.id) + (live ? '?compare=1' : '')}>
            {live ? <CodeXml size={16} /> : <Layers size={16} />}
            {live ? t('Compare fields') : t('Full reference')}
          </a>
        )}
        {!live && matched && (
          <div className="fieldMapping" role="status">
            <code dir="ltr">{active}</code>
            <ArrowRight size={16} aria-hidden="true" />
            <span>
              {!matched.primary
                ? matched.label
                : item.kind === 'auth'
                  ? t('Authorization')
                  : t('Page title')}
            </span>
          </div>
        )}
      </div>
      {live ? (
        <div
          key={item.id}
          className="endpointRender"
          onClick={(event) => {
            // A local jump must not replace the hash that identifies the selected operation.
            if (event.target instanceof Element && event.target.closest('a[href="#playground"]')) {
              event.preventDefault();
              event.currentTarget.querySelector('#playground')?.scrollIntoView();
            }
          }}
        >
          {endpoint}
        </div>
      ) : (
        <div key={item.id} className="previewPair">
          <SpecSource
            id={pointer}
            json={json}
            node={node}
            scroller={source}
            targets={targets}
            active={active}
            example={example}
            trace={(name) => trace(name, 'json')}
            onPreview={() => jump(output.current)}
          />
          <div className="previewJoin" aria-hidden="true">
            <ArrowRight size={22} />
          </div>
          <section className="previewResult" aria-label={t('Rendered preview')}>
            <div className="previewBar">
              <strong>
                <span className="renderMark" aria-hidden="true" />
                {t('Grantha render')}
              </strong>
              <button type="button" className="paneJump" onClick={() => jump(source.current)}>
                {t('Show source')} <ArrowUp size={14} />
              </button>
              {href && (
                <Link href={href} prefetch={false}>
                  {t(label)} <ArrowUpRight size={14} />
                </Link>
              )}
            </div>
            <div
              className="previewOutput"
              ref={output}
              tabIndex={0}
              role="region"
              aria-label={item.label}
            >
              {parts.map(({ field, label, body, primary }, i) => {
                const linked = field && Object.hasOwn(node, field);
                const Heading = primary ? 'h2' : 'h3';
                return (
                  <div
                    className="previewPart"
                    key={i}
                    data-field={field}
                    data-lit={!!field && active === field}
                  >
                    {label && (
                      <Heading>
                        {linked ? (
                          <button
                            type="button"
                            onClick={() => trace(field, 'docs')}
                            aria-pressed={active === field}
                            title={t('Find {field} in the source', { field })}
                          >
                            {label} <ScanLine size={14} aria-hidden="true" />
                          </button>
                        ) : (
                          label
                        )}
                      </Heading>
                    )}
                    {body}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </>
  );
};

// Show the actual keyword, including legacy Swagger and operation-level extensions.
const sourceKeyword = (item: PreviewItem) => {
  const keys = pointerKeys(item.id);
  if (item.kind === 'sdks' && 'sample' in item) return keys.at(-2);
  if (item.kind === 'webhooks' && keys[0] === 'paths') return 'callbacks';
  return keys[0] === 'components' ? keys[1] : keys[0];
};

const categoryOf = (item: PreviewItem) =>
  item.kind === 'overview' && item.section === 'tags' ? 'tags' : item.kind;

export const SpecPreview = ({
  doc,
  items,
  endpoint,
  compare,
  item,
  field,
  example,
}: {
  field: string;
  example: string;
  doc: Node;
  items: PreviewItem[];
  endpoint?: ReactNode;
  compare: boolean;
  item: PreviewItem;
}) => {
  const t = useText();
  const group = items.filter((entry) => categoryOf(entry) === categoryOf(item));
  const position = group.indexOf(item);
  const select = (index: number) => {
    window.location.assign(
      previewHash(group[(index + group.length) % group.length].id) +
        (endpoint && compare ? '?compare=1' : '')
    );
  };
  return (
    <div className="previewWorkspace">
      <nav className="previewKinds" aria-label={t('Preview categories')}>
        {Object.entries(categories).map(([kind, [name, Icon]]) => {
          const current = categoryOf(item) === kind;
          const target = current ? item : items.find((entry) => categoryOf(entry) === kind);
          if (!target) return null;
          return (
            <a
              key={kind}
              href={current ? previewHash(target.id, field, example) : previewHash(target.id)}
              aria-current={current ? 'location' : undefined}
            >
              <span>
                <Icon size={16} aria-hidden="true" /> {t(name)}
              </span>
              <code dir="ltr" aria-hidden="true">
                {sourceKeyword(target)}
              </code>
            </a>
          );
        })}
      </nav>
      <PreviewPair
        endpoint={endpoint}
        compare={compare}
        item={item}
        doc={doc}
        selected={field}
        example={example}
      >
        {group.length > 1 ? (
          <>
            <Choice
              key={categoryOf(item)}
              variant="compact"
              value={position}
              options={group.map((entry, value) => ({
                label: entry.label,
                description: itemDetail(entry, t),
                value,
              }))}
              label={t('Preview definition')}
              onChange={select}
            />
            <div className="previewSteps">
              <button
                type="button"
                aria-label={t('Previous definition')}
                onClick={() => select(position - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <span dir="ltr">
                {position + 1} / {group.length}
              </span>
              <button
                type="button"
                aria-label={t('Next definition')}
                onClick={() => select(position + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </>
        ) : (
          <strong>{item.label}</strong>
        )}
      </PreviewPair>
    </div>
  );
};
