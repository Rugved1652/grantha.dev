import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { Edition } from '@/Types/documentation.types';
import { site } from '@/grantha.config';
import { translator } from '@/lib/language-files';
import { docsFor, homeFor, overviewFor } from '@/lib/docs';
import { loadCatalog } from '@/lib/source';
import { pageAlternates } from '@/lib/routing';
import { operationIndex } from '@/lib/reference';
import { ResourcePage, resourceEntry } from './ResourcePage';
import { ExplorerPage, explorerEntry } from './ExplorerPage';
import { GuidePage } from './GuidePage';
import { ReferenceIndex } from './ReferenceIndex';
import { OperationPage } from './OperationPage';
import { Guide } from './Guide';
import { landingComponents } from './Landing';
import '@/app/landing.css';

interface Page {
  edition: Edition;
  path: string[];
}

const location = ({ edition, path }: Page) => {
  const [section, ...slugs] = path;
  // Look up both raw and encoded MDX slugs. A literal percent sign is a
  // legal filename character and cannot be unconditionally URI-decoded.
  const { guideFor, guides } = docsFor(edition);
  const page = '/' + section === site.guides ? guideFor(slugs) : undefined;
  const relative = page
    ? guides[page.index].url.slice(edition.prefix.length)
    : '/' +
      [section, ...slugs]
        .filter(Boolean)
        .map((part) => (part.includes('%') ? part : encodeURIComponent(part)))
        .join('/');
  const alternates = pageAlternates(edition, relative);
  if (!section && !site.customHome) return { kind: 'home' as const, alternates };
  if (!section || '/' + section === site.guides)
    return { kind: 'guide' as const, slugs, alternates };
  if (section === 'specification' && slugs.length <= 1)
    return { kind: 'explorer' as const, example: slugs[0], alternates };
  const nested = '/' + section === site.reference && slugs.length > 1;
  const resource = nested ? slugs[0] : section;
  if (
    (nested || !slugs.length) &&
    (resource === 'sdks' || resource === 'mcp' || resource === 'websockets')
  )
    return {
      kind: 'resource',
      resource,
      slugs,
      alternates,
    } as const;
  if ('/' + section === site.reference && slugs.length <= 1)
    return { kind: 'reference' as const, slug: slugs[0], alternates };
  notFound();
};

export const documentMetadata = async (props: Page): Promise<Metadata> => {
  const route = location(props);
  const { alternates } = route;
  const { edition } = props;
  const t = await translator(edition);
  if (route.kind === 'home') {
    const { grantha } = homeFor(edition);
    const { title, description } = await loadCatalog(edition);
    return {
      title: { absolute: t(grantha.title) + ' · ' + title },
      description: grantha.description || description,
      alternates,
    };
  }
  if (route.kind === 'guide') {
    const doc = docsFor(edition).guideFor(route.slugs);
    if (!doc && route.slugs.length) notFound();
    return {
      title: doc?.grantha.title ?? t('Overview'),
      description: doc?.grantha.description,
      alternates,
    };
  }
  if (route.kind === 'explorer') {
    const { title, description } = await explorerEntry(edition, route.example);
    return { title, description, alternates };
  }
  if (route.kind === 'resource') {
    const { title, description } = await resourceEntry(edition, route.resource, route.slugs);
    return { title, description, alternates };
  }
  if (!route.slug) {
    const details = overviewFor(edition)?.grantha;
    return {
      title: t(details?.title || 'API Reference'),
      description: details?.description || undefined,
      alternates,
    };
  }
  const { operations } = await loadCatalog(edition);
  const op = operations[operationIndex(operations, route.slug)];
  if (!op) notFound();
  return { title: op.title, description: op.description || op.method + ' ' + op.path, alternates };
};

export const Documentation = async (props: Page) => {
  const route = location(props);
  const { edition } = props;
  if (route.kind === 'guide') return <GuidePage edition={edition} slugs={route.slugs} />;
  if (route.kind === 'explorer') return <ExplorerPage edition={edition} example={route.example} />;
  if (route.kind === 'resource')
    return <ResourcePage edition={edition} kind={route.resource} slugs={route.slugs} />;
  if (route.kind === 'reference')
    return route.slug ? (
      <OperationPage edition={edition} slug={route.slug} />
    ) : (
      <ReferenceIndex edition={edition} />
    );
  const catalog = await loadCatalog(edition);
  const home = homeFor(edition);
  const t = await translator(edition);
  return (
    <Guide
      className="landing prose"
      catalog={catalog}
      prefix={edition.prefix}
      content={home.default}
      components={landingComponents(catalog, edition, t)}
    />
  );
};
