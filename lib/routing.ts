import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { Edition, EditionParams, EditionMenu } from '@/Types/documentation.types';
import { site } from '@/grantha.config';
import { explorerExamples, loadSpec } from './source';
import { docsFor } from './docs';
import { settings } from './settings';
import { scopedPath } from './routes';

export const editionFor = (params: EditionParams) => settings.find(params) ?? notFound();

export const editionPaths = cache(async (edition: Edition) => {
  const guides = docsFor(edition).guides;
  const {
    catalog: { operations },
    resources,
  } = await loadSpec(edition);
  return [
    [],
    [site.guides.slice(1)],
    [site.reference.slice(1)],
    ...resources.pages.map((page) => [page.kind]),
    ...explorerExamples.map(({ id }) => ['specification', id]),
    ...resources.details.map(({ segments }) => [site.reference.slice(1), ...segments]),
    ...guides.filter((g) => g.slugs.length).map((g) => [site.guides.slice(1), ...g.slugs]),
    ...operations.map((op) => [site.reference.slice(1), op.slug]),
  ];
});

// Store only changed paths and missing pages. A stable operationId is a
// stronger match than a slug when two IDs normalize to the same spelling.
export const editionMenu = cache(async (edition: Edition): Promise<EditionMenu> => {
  const { locale, version, prefix } = edition;
  const current = docsFor(edition).guides;
  const destinations: EditionMenu['destinations'] = {};
  const {
    catalog: { operations },
    resources,
  } = await loadSpec(edition);
  for (const other of settings.editions) {
    const changingVersion = other.version.id !== version.id;
    const changingLanguage = other.locale.code !== locale.code;
    if (changingVersion === changingLanguage) continue;
    const changed: Record<string, string> = {};
    const paths = new Set(docsFor(other).guides.map((item) => item.url.slice(other.prefix.length)));
    for (const item of current) {
      const path = item.url.slice(prefix.length);
      if (!paths.has(path)) changed[path] = site.guides;
    }
    if (changingVersion) {
      const { catalog: next, resources: target } = await loadSpec(other);
      for (const page of resources.pages) {
        if (!target.pages.some((otherPage) => otherPage.kind === page.kind))
          changed['/' + page.kind] = site.reference;
      }
      const byKey = new Map(
        target.details.map((item) => [item.key, item.url.slice(other.prefix.length)])
      );
      for (const item of resources.details) {
        const from = item.url.slice(prefix.length);
        const to =
          byKey.get(item.key) ??
          (target.pages.some((page) => page.kind === item.kind) ? '/' + item.kind : site.reference);
        if (from !== to) changed[from] = to;
      }
      const byId = new Map(next.operations.map((op) => [op.id, op.url.slice(other.prefix.length)]));
      for (const op of operations) {
        const from = op.url.slice(prefix.length);
        const to = byId.get(op.id) ?? site.reference;
        if (from !== to) changed[from] = to;
      }
    }
    if (Object.keys(changed).length) destinations[other.prefix] = changed;
  }
  const versions = settings.versions.map(({ id, label, deprecated, preview, latest }) => ({
    id,
    label,
    deprecated,
    preview,
    latest,
  }));
  return {
    prefix,
    version: version.id,
    locale: locale.code,
    versions,
    locales: settings.locales,
    destinations,
  };
});

export const pageAlternates = (edition: Edition, path: string): Metadata['alternates'] => {
  if (!site.origin) return undefined;
  const primary = settings.base;
  const languages: Record<string, string> = {};
  for (const other of settings.editions) {
    if (other.version.id !== edition.version.id) continue;
    if (
      path.startsWith(site.guides + '/') &&
      !docsFor(other).guides.some((g) => g.url === other.prefix + path)
    )
      continue;
    const plain =
      other.locale.code === primary.locale.code && other.version.id === primary.version.id;
    const target =
      plain && !(path === '/' && site.customHome) ? path : scopedPath(other.prefix, path);
    languages[other.locale.code] = new URL(target, site.origin).href;
  }
  return { canonical: languages[edition.locale.code], languages };
};
