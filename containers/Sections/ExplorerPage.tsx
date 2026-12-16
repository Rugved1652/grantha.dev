import { notFound } from 'next/navigation';
import { site } from '@/grantha.config';
import type { Edition } from '@/Types/documentation.types';
import { translator } from '@/lib/language-files';
import { loadExamples, loadSpec } from '@/lib/source';
import { editionMenu } from '@/lib/routing';
import { specPreviews } from '@/lib/openapi/previews';
import { readResources } from '@/lib/openapi/resources';
import { Copy } from '@/ui/components/Copy';

import { OperationPage } from './OperationPage';
import { EditionPicker } from './EditionPicker';
import { SpecExplorer, SpecPicker } from './SpecExplorer';

export const explorerEntry = async (edition: Edition, example?: string) => {
  const [t, published, samples] = await Promise.all([
    translator(edition),
    loadSpec(edition),
    loadExamples(edition.locale.code),
  ]);
  const selected = example ? (samples.find(({ id }) => id === example) ?? notFound()) : undefined;
  const { document, catalog } = selected ?? published;
  const entry =
    published.resources.pages.find((page) => page.kind === 'specification') ?? notFound();
  const name = t(entry.title);
  return {
    title: selected ? catalog.title + ' · ' + name : name,
    description: selected ? catalog.description : t(entry.description),
    name,
    t,
    published,
    samples,
    document,
    catalog,
    url: entry.url + (example ? '/' + example : ''),
  };
};

export const ExplorerPage = async ({
  edition,
  example,
}: {
  edition: Edition;
  example?: string;
}) => {
  const { name, t, published, samples, document, catalog, url } = await explorerEntry(
    edition,
    example
  );
  const menu = await editionMenu(edition);
  const resources = example ? readResources(document, catalog) : published.resources;
  const reference = example ? undefined : edition.prefix + site.reference;
  const versions = example ? [] : menu.versions;
  const options = [{ id: '', catalog: published.catalog }, ...samples].map(
    ({ id, catalog: api }) => ({
      value: edition.prefix + '/specification' + (id ? '/' + id : ''),
      label: api.title,
      description:
        (api.specVersion === '2.0' ? 'Swagger' : 'OpenAPI') +
        ' ' +
        api.specVersion +
        ' · ' +
        (id ? t('Preview only') : t('Published API')),
    })
  );
  return (
    <article className="explorerPage">
      <div className="explorerHeading">
        <h1>{name}</h1>
        <div className="explorerActions">
          <div className="explorerDocument">
            {samples.length ? (
              <SpecPicker url={url} options={options} />
            ) : (
              <strong>{catalog.title}</strong>
            )}
          </div>
          <EditionPicker menu={{ ...menu, versions }} path={url} />
          <Copy label="Copy link" link text="Copy link" />
        </div>
      </div>
      <SpecExplorer
        key={url}
        source={JSON.stringify(document)}
        endpoints={
          example
            ? undefined
            : new Map(
                catalog.operations.map((op) => [
                  op.url,
                  <OperationPage key={op.url} edition={edition} slug={op.slug} embedded />,
                ])
              )
        }
        previews={specPreviews(document, catalog, resources, reference)}
      />
    </article>
  );
};
