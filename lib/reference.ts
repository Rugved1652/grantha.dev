import { english, type Translate } from './languages';
import type { Operation, Parameter, SchemaField } from '@/Types/openapi.types';

export const operationIndex = (operations: Operation[], slug: string) =>
  operations.findIndex((op) => op.slug === slug || encodeURIComponent(op.slug) === slug);

export const locations = {
  path: 'Path parameters',
  query: 'Query parameters',
  querystring: 'Query string',
  header: 'Headers',
  cookie: 'Cookies',
};
export const parameterGroups = (params: Parameter[]) =>
  Object.entries(locations)
    .map(([key, label]) => ({
      key,
      label,
      items: params.filter((param) => param.location === key),
    }))
    .filter((group) => group.items.length);

const markdownField = (item: SchemaField, t: Translate, indent = ''): string =>
  [
    `${indent}- \`${item.name}\` (${item.type}${item.required ? ', ' + t('required') : ''}) ${item.description}`,
    item.defaultValue !== undefined && `${indent}  ${t('Default')} ${item.defaultValue}`,
    item.choices.length > 0 && `${indent}  ${t('Values')} ${item.choices.join(', ')}`,
    ...item.fields.map((child) => markdownField(child, t, indent + '  ')),
  ]
    .filter(Boolean)
    .join('\n');

export const toMarkdown = (op: Operation, t: Translate = english) =>
  [
    '# ' + op.title,
    op.description,
    op.docs?.url,
    '\`' + op.method + ' ' + op.path + '\`',
    ...op.servers.map((server) => server.name + ' — ' + server.url),
    ...op.auth.map(
      (group) =>
        group.map((scheme) => scheme.id + ' (' + scheme.scheme + ')').join(' + ') || t('Public')
    ),
    ...parameterGroups(op.parameters).map(({ label, items }) =>
      ['## ' + t(label), ...items.map((item) => markdownField(item, t))].join('\n')
    ),
    ...(op.body?.content ?? []).map((item) =>
      [
        '## ' + t('Request body'),
        item.mime,
        markdownField(item.schema, t),
        '\`\`\`',
        item.example,
        '\`\`\`',
      ].join('\n')
    ),
    '## ' + t('Responses'),
    ...op.responses.map((response) =>
      [
        response.status + ' ' + response.description,
        ...response.headers.map((item) => markdownField(item, t)),
        ...response.links.map(
          (link) =>
            link.name + ' ' + (link.operationId || link.operationRef) + ' ' + link.description
        ),
        ...response.content.map((item) => markdownField(item.schema, t)),
      ].join('\n')
    ),
    ...op.callbacks.map((item) =>
      [item.name, item.method, item.pattern, item.description].join(' ')
    ),
    ...op.samples.map((sample) =>
      [
        '## ' + sample.label,
        sample.source
          ? '\`\`\`' + sample.language + '\n' + sample.source + '\n\`\`\`'
          : sample.link,
      ].join('\n')
    ),
  ]
    .filter(Boolean)
    .join('\n\n');
