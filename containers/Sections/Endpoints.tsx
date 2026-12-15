'use client';
import { Choice, choices } from '@/ui/components/Choice';
import { useText } from '@/ui/components/Language';
import { TextField } from '@/ui/components/TextInput';

import { Button } from '@/ui/components/Button';

import { useState } from 'react';
import Link from 'next/link';
import { Box, ChevronRight, LockKeyhole, Search } from 'lucide-react';
import type { NavigationEndpoint } from '@/Types/openapi.types';
import { TopicIcon } from '@/ui/components/TopicIcon';
import { Method } from '@/ui/components/Method';

type Item = NavigationEndpoint & { protected: boolean };

export const Endpoints = ({ items }: { items: Item[] }) => {
  const t = useText();
  const [query, setQuery] = useState('');
  const [method, setMethod] = useState('');
  const methods = [...new Set(items.map((item) => item.method))];
  const terms = query.toLowerCase().split(/\s+/);
  const results = items.filter((item) => {
    if (method && method !== item.method) return false;
    const text = [item.title, item.method, item.path, item.group, item.groupLabel, item.id]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  return (
    <>
      <div className="filterEndpoints">
        <label>
          <Search size={16} />
          <TextField
            type="search"
            aria-label={t('Filter endpoints')}
            placeholder={t('Filter endpoints…')}
            value={query}
            onChange={setQuery}
          />
        </label>
        <Choice
          variant="compact"
          label={t('Filter by method')}
          value={method}
          onChange={setMethod}
          options={[{ value: '', label: t('All methods') }, ...choices(methods)]}
        />
      </div>
      <div className="filterCount" role="status">
        {t('{shown} of {total} endpoints', { shown: results.length, total: items.length })}
        {(query || method) && (
          <Button
            variant="plain"
            type="button"
            onClick={() => {
              setQuery('');
              setMethod('');
            }}
          >
            {t('Clear filters')}
          </Button>
        )}
      </div>
      {Object.entries(Object.groupBy(results, (item) => item.group)).map(([group, entries]) => (
        <section key={group}>
          <h2>
            <TopicIcon name={entries?.[0].icon ?? group} label={group} fallback={Box} size={18} />
            {entries?.[0].groupLabel ?? group}
          </h2>
          {entries?.map((item) => (
            <Link key={item.id} href={item.url} prefetch={false} className="indexRow">
              <Method method={item.method} />
              <code>{item.path}</code>
              <span className={item.deprecated ? 'deprecated' : ''}>{item.title}</span>
              {item.protected && (
                <LockKeyhole aria-label={t('Authentication required')} size={14} />
              )}
              <ChevronRight size={16} />
            </Link>
          ))}
        </section>
      ))}
      {!results.length && (
        <p>{t('No matching endpoints. Try another method or a shorter search.')}</p>
      )}
    </>
  );
};
