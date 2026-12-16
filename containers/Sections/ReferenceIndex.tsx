import { overviewFor } from '@/lib/docs';
import { Guide } from './Guide';
import { Incoming } from './Incoming';
import Link from 'next/link';
import { ArrowRight, FileJson } from 'lucide-react';
import { TopicIcon } from '@/ui/components/TopicIcon';
import { resourceMenu } from '@/lib/openapi/resources';
import { DocsLink } from '@/ui/components/DocsLink';
import { loadSpec } from '@/lib/source';
import { Endpoints } from '@/containers/Sections/Endpoints';
import { Copy } from '@/ui/components/Copy';
import { Description } from '@/ui/components/Description';

import type { Edition } from '@/Types/documentation.types';
import { translator } from '@/lib/language-files';

export const ReferenceIndex = async ({ edition }: { edition: Edition }) => {
  const t = await translator(edition);
  const { catalog, resources } = await loadSpec(edition);
  const { title, version, description, operations, webhooks, docs, tagDocs } = catalog;
  const overview = overviewFor(edition);
  const pages = resourceMenu(resources.pages, t);
  const links = pages.filter((page) => page.kind !== 'specification');
  const explorer = pages.find((page) => page.kind === 'specification');
  const items = operations.map(
    ({ id, method, group, groupLabel, icon, url, title, path, deprecated, auth }) => ({
      id,
      method,
      group,
      groupLabel,
      icon,
      url,
      title,
      path,
      deprecated,
      protected: auth.length > 0 && auth.every((option) => option.length > 0),
    })
  );
  return (
    <article className="referenceIndex">
      <div className="trail">
        {explorer && (
          <Link className="specOrigin" href={explorer.url} title={explorer.title}>
            <FileJson size={15} aria-hidden="true" />
            <span>{title}</span>
          </Link>
        )}
        <bdi>{version}</bdi>
        <Copy label="Copy link" link text="Copy link" />
      </div>
      <h1>{t(overview?.grantha.title || 'API Reference')}</h1>
      {overview ? (
        <Guide
          catalog={catalog}
          prefix={edition.prefix}
          className="referenceIntro prose"
          content={overview.default}
        />
      ) : (
        <Description>{description}</Description>
      )}
      <DocsLink link={docs} />
      {links.length > 0 && (
        <nav className="resourceLinks" aria-label={title}>
          {links.map((page) => (
            <Link href={page.url} key={page.kind}>
              <TopicIcon name={page.icon ?? page.kind} size={17} />
              <span>{page.title}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ))}
        </nav>
      )}
      {operations.length > 0 && <Endpoints items={items} />}
      <Incoming t={t} items={webhooks} prefix={edition.prefix} />
      {Object.keys(tagDocs).length > 0 && (
        <section className="docLinks">
          <h2>{t('Related documentation')}</h2>
          {Object.entries(tagDocs).map(([name, link]) => (
            <DocsLink key={name} link={link} label={name} />
          ))}
        </section>
      )}
    </article>
  );
};
