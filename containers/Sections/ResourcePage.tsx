import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { notFound } from 'next/navigation';
import { loadSpec } from '@/lib/source';
import { translator } from '@/lib/language-files';
import { detailAt } from '@/lib/openapi/resource-pages';
import { resourceMenu } from '@/lib/openapi/resources';
import type { ResourceKind } from '@/Types/resources.types';
import type { Edition } from '@/Types/documentation.types';
import { site } from '@/grantha.config';
import { Copy } from '@/ui/components/Copy';
import { Pager } from './Reference';
import { SdkReference } from './SdkReference';
import { settings } from '@/lib/settings';
import { SocketReference } from './SocketReference';
import { McpReference } from './McpReference';

type ReferenceKind = Exclude<ResourceKind, 'specification'>;

export const resourceEntry = async (edition: Edition, kind: ReferenceKind, slugs: string[]) => {
  const { resources } = await loadSpec(edition);
  if (slugs.length) return detailAt(resources.details, slugs) ?? notFound();
  return (
    resourceMenu(resources.pages, await translator(edition)).find((page) => page.kind === kind) ??
    notFound()
  );
};

export const ResourcePage = async ({
  edition,
  kind,
  slugs,
}: {
  edition: Edition;
  kind: ReferenceKind;
  slugs: string[];
}) => {
  const { catalog, resources, document } = await loadSpec(edition);
  const detail = slugs.length ? (detailAt(resources.details, slugs) ?? notFound()) : undefined;
  const t = await translator(edition);
  const { operations } = catalog;
  const parent = resourceMenu(resources.pages, t).find((item) => item.kind === kind) ?? notFound();
  const page = detail ?? parent;
  const heading = (
    <>
      <div className="trail">
        <Link href={edition.prefix + site.reference}>{t('API Reference')}</Link>
        <ChevronRight size={13} />
        {detail ? <Link href={parent.url}>{parent.title}</Link> : <span>{catalog.title}</span>}
        <Copy label="Copy link" link text="Copy link" />
      </div>
      <h1>{page.title}</h1>
    </>
  );
  const entries = resources.details.filter((item) => item.kind === kind);
  const index = detail ? entries.indexOf(detail) : -1;
  const demoPath = '/sandbox/' + edition.version.id + '/mcp';
  const { mcp, sdks, channels } = resources;
  const demoUrl = settings.demo
    ? mcp?.servers.find((server) => server.url === demoPath)?.url
    : undefined;
  return (
    <div className="reference protocolReference">
      {kind === 'websockets' && (
        <SocketReference
          key={page.url}
          heading={heading}
          channel={channels[detail?.index ?? 0]}
          directory={
            detail
              ? undefined
              : entries.map(({ url, title, index }) => ({
                  url,
                  title,
                  sourceIndex: channels[index].index,
                }))
          }
          demo={settings.demo}
        />
      )}
      {kind === 'mcp' && mcp && (
        <McpReference
          heading={heading}
          entries={entries}
          detail={detail}
          demoUrl={demoUrl}
          mcp={mcp}
          operations={operations}
          t={t}
          document={document}
        />
      )}
      {kind === 'sdks' && (
        <SdkReference
          heading={heading}
          entries={entries}
          detail={detail}
          sdks={sdks}
          operations={operations}
          t={t}
          document={document}
        />
      )}
      {detail && <Pager t={t} previous={entries[index - 1] ?? parent} next={entries[index + 1]} />}
    </div>
  );
};
