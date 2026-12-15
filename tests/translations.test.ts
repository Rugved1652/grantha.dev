import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseLabels, languageOrder } from '@/lib/language-files';
import { inputMessage, RequestInputError, translate } from '@/lib/languages';
import { translateDocument } from '@/lib/openapi/translations';
import { parseSpec } from '@/lib/openapi/catalog';
import { jsonPreview } from '@/lib/json-preview';
import { toMarkdown } from '@/lib/reference';
import { initialDraft, prepare } from '@/lib/request';
import { handleDemo } from '@/lib/demo/handler';

const raw = await readFile('examples/grantha-v2.yaml', 'utf8');
const overlay = (target: string, update: unknown, options: Record<string, unknown> = {}) =>
  JSON.stringify({
    overlay: '1.1.0',
    info: { title: 'Local copy', version: '1' },
    actions: [{ target, update, ...options }],
  });

test('translates documentation across layers while preserving identifiers, examples, references and requests', async () => {
  const layers = await Promise.all(
    ['hi.yaml', 'v2/hi.yaml', 'v2/hi.overlay.yaml'].map((file) =>
      readFile('examples/translations/' + file, 'utf8')
    )
  );
  const { catalog, document } = await parseSpec(raw, layers);
  const original = await parseSpec(raw);
  const before = original.catalog.operations[0];
  const first = catalog.operations[0];
  assert.equal(first.title, 'उपयोगकर्ताओं की सूची');
  assert.equal(first.group, 'Users');
  assert.equal(first.groupLabel, 'उपयोगकर्ता');
  assert.equal(catalog.operations.find((item) => item.id === 'getUsage')?.icon, 'Activity');
  assert.match(first.description, /मिलान/);
  assert.match(first.parameters[0].description, /पेज/);
  assert.equal(first.parameters[0].initial, '2');
  assert.equal(first.responses[0].content[0].example, before.responses[0].content[0].example);
  assert.match(JSON.stringify(document), /#\/components\/schemas\/User/);
  assert.doesNotMatch(JSON.stringify(original.document), /उपयोगकर्ता/);
  assert.equal(first.url, before.url);
  assert.equal(first.id, before.id);
  const origin = 'https://docs.example.test';
  assert.deepEqual(
    prepare(first, initialDraft(first), origin),
    prepare(before, initialDraft(before), origin)
  );
  assert.match(
    toMarkdown(first, translate({ 'Query parameters': 'क्वेरी पैरामीटर' })),
    /## क्वेरी पैरामीटर/
  );
});

test('localizes implicit tag names and supports quoted selectors, indexes and wildcards', async () => {
  const base = {
    openapi: '3.0.3',
    info: { title: 'Books', version: '1' },
    paths: {
      '/books': {
        get: {
          operationId: 'books',
          tags: ['Books'],
          summary: 'List books',
          responses: {
            '200': { description: 'List' },
            '400': { description: 'Invalid' },
          },
        },
      },
    },
  };
  const { catalog } = await parseSpec(JSON.stringify(base), [
    'info: {title: Bibliothèque}\ntags: {Books: Livres}\noperations: {books: Catalogue, missing: Autre}',
    overlay('$.paths["/books"].get.responses.*', { description: 'Réponse' }),
    overlay("$.paths['/books'].get.responses['200']", { description: 'Liste' }),
    overlay('$.tags[0]', { description: 'Ressources' }),
  ]);
  assert.equal(catalog.title, 'Bibliothèque');
  assert.equal(catalog.tags.Books, 'Ressources');
  assert.equal(catalog.operations[0].groupLabel, 'Livres');
  assert.equal(catalog.operations[0].title, 'Catalogue');
  assert.deepEqual(
    catalog.operations[0].responses.map((x) => x.description),
    ['Liste', 'Réponse']
  );
});

test('limits overlay changes to text and keeps user data, configuration and examples intact', () => {
  const doc = {
    info: { title: 'Original' },
    'x-websockets': [
      {
        name: 'messages',
        incoming: { title: 'Frame' },
        messages: [{ title: 'Sample', example: { title: 'Frame' } }],
      },
      { name: 'without-examples', incoming: { title: 'Frame' } },
    ],
    components: {
      schemas: {
        User: {
          type: 'object',
          properties: { title: { type: 'string', example: { title: 'A' } } },
          default: { title: 'Original' },
        },
      },
    },
  };
  for (const target of [
    "$['x-websockets'][0].incoming",
    "$['x-websockets'][1].incoming",
    "$['x-websockets'][0].messages[0].example",
    '$.components.schemas.User.properties.title.example',
    '$.components.schemas.User.default',
    '$.components.schemas.User.properties',
    '$.components.schemas',
    '$.info.title',
  ])
    assert.throws(
      () => translateDocument(doc, overlay(target, { title: 'Other' })),
      /documentation objects/
    );
  for (const target of [
    '$..description',
    '$.paths[?(@.method)]',
    '$.constructor',
    "$['__proto__']",
    'paths',
  ])
    assert.throws(() => translateDocument(doc, overlay(target, { title: 'Other' })), /target/i);
  for (const unsafe of [
    { url: 'https://other.test' },
    { operationId: 'changed' },
    { example: 'secret' },
    { title: { nested: 'x' } },
    { security: [] },
  ])
    assert.throws(() => translateDocument(doc, overlay('$.absent', unsafe)), /can be translated/);
  for (const action of [{ remove: true }, { copy: '$.info' }])
    assert.throws(
      () => translateDocument(doc, overlay('$.info', { title: 'Other' }, action)),
      /text updates/
    );
  assert.throws(
    () => translateDocument(doc, 'operations: {unused: {operationId: changed}}'),
    /can be translated/
  );
  assert.throws(() => translateDocument(doc, 'servers: []'), /Unknown translation section/);
  assert.equal(doc.info.title, 'Original');
  assert.equal(doc.components.schemas.User.properties.title.example.title, 'A');
});

test('validates dictionary placeholders, uses the fallback once and formats local input errors', () => {
  assert.deepEqual(languageOrder('en', 'en'), ['en']);
  assert.deepEqual(languageOrder('hi', 'en'), ['en', 'hi']);
  const t = translate(
    parseLabels(
      JSON.stringify({
        'Build with {brand}': '{brand} के साथ बनाएँ',
        'Enter a value for {name}.': '{name} का मान डालें।',
        'Invalid JSON at line {line}, column {column} ({reason}).':
          'पंक्ति {line}, कॉलम {column} पर JSON मान्य नहीं है ({reason})।',
      })
    )
  );
  assert.equal(t('Unknown label'), 'Unknown label');
  assert.equal(t('constructor'), 'constructor');
  assert.equal(t('Build with {brand}', { brand: 'Grantha' }), 'Grantha के साथ बनाएँ');
  assert.match(
    inputMessage(new RequestInputError('Enter a value for {name}.', { name: 'user_id' }), t),
    /user_id का मान/
  );
  assert.match(jsonPreview('{\n"x":}', t).error ?? '', /पंक्ति 2/);
  assert.throws(() => parseLabels('[]'), /dictionary/);
  assert.throws(() => parseLabels('{"yes":false}'), /non-empty/);
  assert.throws(() => parseLabels('{"__proto__":"word"}'), /non-empty/);
  assert.throws(() => parseLabels('{"{source}":"{target}"}'), /placeholders/);
  assert.throws(() => parseLabels('{"{name}":"{name}{name}"}'), /placeholders/);
});

test('the preview sandbox serves exactly the preview routes and default page size', async () => {
  const { catalog } = await parseSpec(raw);
  for (const operation of catalog.operations) {
    const draft = initialDraft(operation);
    for (const scheme of operation.auth[draft.auth] ?? [])
      draft.secrets[scheme.id] = 'grantha_demo';
    const request = prepare(operation, draft, 'https://docs.example.test');
    const url = new URL(request.url);
    assert.match(url.pathname, /^\/sandbox\/v2\//);
    const result = await handleDemo(
      new Request(url, request),
      url.pathname.split('/').slice(3),
      'v2'
    );
    assert.equal(result.ok, true, operation.id + ' got ' + result.status);
    assert.ok(operation.responses.some((response) => response.status === String(result.status)));
  }
  const get = (resource: string) =>
    handleDemo(new Request('https://docs.example.test/sandbox/v2/' + resource), [resource], 'v2');
  const users = await (await get('users')).json();
  assert.equal(users.data.length, 2);
  assert.equal(users.total, 12);
  assert.equal((await get('projects')).status, 404);
  assert.equal((await get('webhooks')).status, 401);
});
