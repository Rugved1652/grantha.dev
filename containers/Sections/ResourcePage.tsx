import Link from 'next/link';
import { ChevronRight, ArrowUpRight, ArrowRight } from 'lucide-react';
import { notFound } from 'next/navigation';
import { loadSpec } from '@/lib/source';
import { translator } from '@/lib/language-files';
import { resourceMenu } from '@/lib/openapi/resources';
import { docUrl } from '@/lib/openapi/links';
import { str, object } from '@/lib/openapi/values';
import type { ResourceEntry, ResourceKind } from '@/Types/resources.types';
import type { Edition } from '@/Types/documentation.types';
import { site } from '@/grantha.config';
import { TopicIcon } from '@/ui/components/TopicIcon';
import { Copy } from '@/ui/components/Copy';
import { DocsLink } from '@/ui/components/DocsLink';
import { SpecExplorer } from './SpecExplorer';
import { SdkReference } from './SdkReference';
import { settings } from '@/lib/settings';
import { SocketReference } from './SocketReference';
import { McpReference } from './McpReference';

export const resourceEntry = async (edition: Edition, kind: ResourceKind) => {
  const { resources } = await loadSpec(edition);
  return (
    resourceMenu(resources.pages, await translator(edition)).find((page) => page.kind === kind) ??
    notFound()
  );
};

export const ResourceLinks = ({ pages }: { pages: ResourceEntry[] }) => (
  <div className="resourceLinks">
    {pages.map((page) => (
      <Link href={page.url} key={page.kind}>
        <TopicIcon name={page.icon ?? page.kind} size={17} />
        <span>{page.title}</span>
        <ArrowRight size={15} />
      </Link>
    ))}
  </div>
);

export const ResourcePage = async ({ edition, kind }: { edition: Edition; kind: ResourceKind }) => {
  const { catalog, resources, document } = await loadSpec(edition);
  const page = await resourceEntry(edition, kind);
  const t = await translator(edition);
  const { operations } = catalog;
  const base = docUrl(document.$self);
  const info = object(document.info);
  const license = object(info.license);
  const licenseName = str(license.name);
  const licenseUrl = docUrl(license.url, base);
  const contact = object(info.contact);
  const contactUrl = docUrl(contact.url, base);
  const terms = docUrl(info.termsOfService, base);
  return (
    <article className="resourcePage">
      <div className="trail">
        <Link href={edition.prefix + site.reference}>{t('API Reference')}</Link>
        <ChevronRight size={13} />
        <span>{catalog.title}</span>
        <Copy label="Copy link" link text="Copy link" />
      </div>
      <h1>{page.title}</h1>
      <p className="resourceIntro">{page.description}</p>
      {kind === 'specification' && (
        <>
          <div className="specPills">
            <span>
              {catalog.specVersion === '2.0' ? 'Swagger' : 'OpenAPI'} {catalog.specVersion}
            </span>
            <span>
              {t('API version')} {catalog.version}
            </span>
            {licenseName &&
              (licenseUrl ? (
                <a href={licenseUrl} rel="noreferrer">
                  {licenseName}
                  <ArrowUpRight size={13} />
                </a>
              ) : (
                <span>{licenseName}</span>
              ))}
            {contactUrl && (
              <DocsLink
                link={{ url: contactUrl, description: str(contact.name) || t('Contact') }}
              />
            )}
            {terms && <DocsLink link={{ url: terms, description: t('Terms of service') }} />}
            <DocsLink link={catalog.docs} />
          </div>
          <SpecExplorer source={JSON.stringify(document)} />
        </>
      )}
      {kind === 'sdks' && <SdkReference sdks={resources.sdks} operations={operations} t={t} />}
      {kind === 'websockets' && (
        <SocketReference channels={resources.channels} demo={settings.demo} t={t} />
      )}
      {kind === 'mcp' && resources.mcp && (
        <McpReference
          demoUrl={settings.demo ? '/sandbox/' + edition.version.id + '/mcp' : undefined}
          mcp={resources.mcp}
          operations={operations}
          t={t}
        />
      )}
    </article>
  );
};
