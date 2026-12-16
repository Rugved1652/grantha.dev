import type { Edition } from '@/Types/documentation.types';
import type { SchemaField } from '@/Types/openapi.types';
import { site } from '@/grantha.config';
import { docsFor, overviewFor } from './docs';
import { resourceTerms } from './openapi/resources';
import { loadSpec } from './source';

const describe = (item: SchemaField): string =>
  [item.name, item.type, item.description, ...item.choices, ...item.fields.map(describe)].join(' ');

export const searchIndex = async (edition: Edition) => {
  const { catalog, document, resources } = await loadSpec(edition);
  const { operations } = catalog;
  const { guides, guideFor, notesFor } = docsFor(edition);
  const entries = operations.map((op) => [
    op.url,
    [
      op.groupLabel,
      op.description,
      ...op.tags,
      ...op.samples.map((item) => item.label),
      ...op.callbacks.map((item) => item.name),
      ...op.parameters.map(describe),
      ...(op.body?.content.map((item) => describe(item.schema)) ?? []),
      ...op.responses.map((response) =>
        [
          response.status,
          response.description,
          ...response.headers.map(describe),
          ...response.links.map((item) => item.name),
          ...response.content.map((media) => describe(media.schema)),
        ].join(' ')
      ),
      notesFor(op.slug)?.grantha.text ?? '',
    ].join(' '),
  ]);
  const articles = guides.map((guide) => [guide.url, guideFor(guide.slugs)?.grantha.text ?? '']);
  const intro = overviewFor(edition)?.grantha;
  articles.push([
    edition.prefix + site.reference,
    [intro?.text, intro?.description, catalog.description].filter(Boolean).join(' '),
  ]);
  const details = resources.details.map(
    ({ url, identifier, title, kind, section, description, index }) => [
      url,
      [
        identifier,
        title,
        kind,
        section,
        description,
        ...(section === 'channels'
          ? resources.channels[index].messages.map((message) => message.title)
          : []),
        ...(section === 'clients'
          ? [resources.sdks[index].language, resources.sdks[index].packageName]
          : []),
        ...(section === 'samples' ? operations[index].samples.map((sample) => sample.label) : []),
      ].join(' '),
    ]
  );
  return Response.json(
    Object.fromEntries([
      ...entries,
      ...articles,
      ...resourceTerms(document, resources, catalog),
      ...details,
    ])
  );
};
