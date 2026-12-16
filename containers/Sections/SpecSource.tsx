'use client';

import { useMemo, useState, type RefObject } from 'react';
import { ArrowDown, ArrowUpRight, FileJson } from 'lucide-react';
import { highlightLine } from '@/ui/components/CodeBlock';
import { Copy } from '@/ui/components/Copy';
import { useText } from '@/ui/components/Language';
import type { Node } from '@/lib/openapi/values';

// Work from the same indented string we copy. Only direct keys start at two
// spaces, so a nested "description" cannot highlight the page description.
const groups = (text: string, node: Node) => {
  const keys = Object.keys(node);
  const result: { field: string; offset: number; lines: string[] }[] = [];
  let index = 0;
  text.split('\n').forEach((line, offset) => {
    const member = line.startsWith('  "');
    if (!offset || member || line === '}')
      result.push({ field: member ? (keys[index++] ?? '') : '', offset, lines: [] });
    result[result.length - 1].lines.push(line);
  });
  return result;
};

// Find one direct child of a response map or message array in the
// pretty-printed JSON. Deeper keys and example text can't start a match.
const exampleRange = (lines: string[], value: unknown, example: string) => {
  if (!example || !value || typeof value !== 'object') return;
  const index = Object.keys(value).indexOf(example);
  if (index < 0) return;
  const starts = lines.flatMap((line, i) => (/^    [^ \]}]/.test(line) ? [i] : []));
  return { start: starts[index], end: starts[index + 1] ?? lines.length - 1 };
};

interface Props {
  id: string;
  json: string;
  node: Node;
  scroller: RefObject<HTMLPreElement | null>;
  targets: Set<string>;
  active: string;
  example: string;
  trace: (field: string) => void;
  onPreview: () => void;
}

export const SpecSource = ({
  id,
  json,
  node,
  scroller,
  targets,
  active,
  example,
  trace,
  onPreview,
}: Props) => {
  const t = useText();
  const members = useMemo(() => groups(json, node), [json, node]);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const toggle = (name: string) => {
    const next = new Set(expanded);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    setExpanded(next);
  };
  const long = json.length > 64000;
  return (
    <div className="playground specSource">
      <div className="panel">
        <div className="previewBar">
          <strong>
            <FileJson size={20} aria-hidden="true" />
            {t('OpenAPI spec')}
          </strong>
          <button type="button" className="paneJump" onClick={onPreview}>
            {t('Show preview')} <ArrowDown size={14} />
          </button>
          <Copy label="Copy JSON" text="Copy JSON" value={json} />
        </div>
        <div className="previewPointer" dir="ltr">
          <a href={id} title={t('View in OpenAPI')}>
            <span>{id}</span>
            <ArrowUpRight size={13} />
          </a>
          <Copy label="Copy JSON Pointer" value={id} />
        </div>
        <pre
          ref={scroller}
          className="codeBlock sourceLines"
          dir="ltr"
          tabIndex={0}
          aria-label={t('OpenAPI source')}
        >
          <code>
            {members.map(({ field, offset, lines }) => {
              const linked = targets.has(field);
              const range =
                active === field ? exampleRange(lines, node[field], example) : undefined;
              const foldable = !!field && lines.length > 1 && (!linked || lines.length > 60);
              const folded = foldable && active !== field && !expanded.has(field);
              const key = JSON.stringify(field);
              const line = lines[0];
              const comma = lines.at(-1)?.endsWith(',') ? ',' : '';
              return (
                <span
                  key={offset}
                  className="sourceGroup"
                  data-field={field || undefined}
                  data-lit={!!active && active === field}
                >
                  {(folded ? [line] : lines).map((text, i) => (
                    <span
                      key={i}
                      className="line"
                      data-number={offset + i + 1}
                      data-example={
                        range && i >= range.start && i < range.end ? example : undefined
                      }
                    >
                      <span>
                        {!i && field ? (
                          <>
                            {'  '}
                            {linked ? (
                              <button
                                type="button"
                                className="key"
                                aria-pressed={active === field}
                                title={t('Find {field} in the preview', { field })}
                                onClick={() => trace(field)}
                              >
                                {key}
                              </button>
                            ) : (
                              <span className="key">{key}</span>
                            )}
                            {folded ? (
                              <>
                                {': '}
                                <button
                                  type="button"
                                  className="foldSource"
                                  aria-expanded="false"
                                  aria-label={t('Expand {field}', { field })}
                                  onClick={() => toggle(field)}
                                >
                                  {Array.isArray(node[field]) ? '[…]' : '{…}'}
                                </button>
                                {comma}
                              </>
                            ) : (
                              <>
                                {highlightLine(text.slice(key.length + 2))}
                                {foldable && active !== field && (
                                  <button
                                    type="button"
                                    className="foldSource"
                                    aria-expanded="true"
                                    aria-label={t('Collapse {field}', { field })}
                                    onClick={() => toggle(field)}
                                  >
                                    −
                                  </button>
                                )}
                              </>
                            )}
                          </>
                        ) : long ? (
                          text
                        ) : (
                          highlightLine(text)
                        )}
                      </span>
                    </span>
                  ))}
                </span>
              );
            })}
          </code>
        </pre>
      </div>
    </div>
  );
};
