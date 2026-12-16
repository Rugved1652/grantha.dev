import { OnThisPage } from '@/containers/Sections/OnThisPage';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Description } from '@/ui/components/Description';
import { notFound } from 'next/navigation';
import { loadCatalog } from '@/lib/source';
import { docsFor } from '@/lib/docs';
import type { Edition } from '@/Types/documentation.types';
import { translator } from '@/lib/language-files';
import { Pager } from '@/containers/Sections/Reference';
import { Guide } from '@/containers/Sections/Guide';
import { Copy } from '@/ui/components/Copy';

export const GuidePage = async ({ edition, slugs }: { edition: Edition; slugs: string[] }) => {
  const { guides, guideFor } = docsFor(edition);
  const page = guideFor(slugs);
  const catalog = await loadCatalog(edition);
  const t = await translator(edition);
  if (!page && !slugs.length)
    return (
      <article className="guide">
        <div className="trail">{t('Overview')}</div>
        <h1>{catalog.title}</h1>
        <div className="prose">
          <Description>{catalog.description}</Description>
          {guides.length > 0 && (
            <ul>
              {guides.map((item) => (
                <li key={item.url}>
                  <Link href={item.url}>{item.title}</Link>
                </li>
              ))}
            </ul>
          )}
          <h2>{t('API Reference')}</h2>
          <ul>
            {catalog.operations.map((op) => (
              <li key={op.id}>
                <Link href={op.url}>{op.title}</Link>{' '}
                <code>
                  {op.method} {op.path}
                </code>
              </li>
            ))}
          </ul>
        </div>
      </article>
    );
  if (!page) notFound();
  const guide = guides[page.index];
  const parent = guide.parentUrl ? guides.find((item) => item.url === guide.parentUrl) : undefined;
  const peers = guides.filter((item) => item.parentUrl === guide.parentUrl);
  const index = peers.indexOf(guide);
  const { headings } = page.grantha;
  return (
    <div className="guideShell">
      <article className="guide">
        <div className="trail">
          {t('Guides')}
          {parent && (
            <>
              <ChevronRight size={13} />
              <Link href={parent.url}>{parent.title}</Link>
            </>
          )}
          <Copy label="Copy link" text="Copy link" link />
        </div>
        <h1 lang={page.grantha.language}>{page.grantha.title}</h1>
        <Guide
          prefix={edition.prefix}
          language={page.grantha.language}
          catalog={catalog}
          content={page.default}
        />
        <Pager
          t={t}
          previous={peers[index - 1] ?? parent}
          next={peers[index + 1] ?? (parent ? undefined : catalog.operations[0])}
        />
      </article>
      {headings.length > 0 && <OnThisPage headings={headings} />}
    </div>
  );
};
