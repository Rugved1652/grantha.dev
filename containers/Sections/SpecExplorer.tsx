'use client';

import { type ReactNode, useMemo, useSyncExternalStore } from 'react';
import { FileJson } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Choice } from '@/ui/components/Choice';
import { useText } from '@/ui/components/Language';
import { pointerKeys, relatedPreview } from '@/lib/openapi/explorer';
import type { PreviewItem } from '@/lib/openapi/previews';
import { SpecPreview } from './SpecPreview';
import type { Node } from '@/lib/openapi/values';

const watchHash = (change: () => void) => {
  window.addEventListener('hashchange', change);
  return () => window.removeEventListener('hashchange', change);
};
const getHash = () => window.location.hash;
const initial = () => '';

export const SpecPicker = ({
  url,
  options,
}: {
  url: string;
  options: { value: string; label: string; description: string }[];
}) => {
  const t = useText();
  const router = useRouter();
  return (
    <Choice
      label={t('OpenAPI document')}
      value={url}
      variant="edition"
      className="editionSelect specPicker"
      icon={<FileJson size={16} aria-hidden="true" />}
      options={options}
      onChange={(value) => router.push(value)}
    />
  );
};

export const SpecExplorer = ({
  source,
  previews,
  endpoints,
}: {
  endpoints?: Map<string, ReactNode>;
  source: string;
  previews: PreviewItem[];
}) => {
  const t = useText();
  const doc: Node = useMemo(() => JSON.parse(source), [source]);
  const location = useSyncExternalStore(watchHash, getHash, initial);
  const previewing = !location || location.startsWith('#preview/');
  const [fragment, search] = previewing ? location.split('?', 2) : [location, ''];
  const hash = previewing ? '#' + fragment.slice('#preview'.length) : fragment;
  const params = new URLSearchParams(search);
  const address = hash;
  const preview = relatedPreview(previews, address) ?? previews[0];
  // A raw pointer can be more precise than the corresponding preview.
  const base = [preview.source, preview.id].find((id) => id && address.startsWith(id + '/'));
  const nested = base ? pointerKeys(address).slice(pointerKeys(base).length) : [];
  const field = params.get('field') ?? nested[0] ?? '';
  const example =
    field === 'responses' || field === 'messages' ? (params.get('example') ?? nested[1] ?? '') : '';
  return (
    <section className="specExplorer" aria-label={t('OpenAPI explorer')}>
      <SpecPreview
        endpoint={preview.kind === 'api' && preview.href ? endpoints?.get(preview.href) : undefined}
        compare={!previewing || !!field || params.has('compare')}
        doc={doc}
        items={previews}
        item={preview}
        field={field}
        example={example}
      />
    </section>
  );
};
