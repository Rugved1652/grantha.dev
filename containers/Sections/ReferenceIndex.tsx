import { overviewFor } from '@/lib/docs';
import { Guide } from './Guide';
import { Incoming } from './Incoming';
import { ResourceLinks } from './ResourcePage';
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
        <span>{title}</span> · {version}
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
      <ResourceLinks pages={resourceMenu(resources.pages, t)} />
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
