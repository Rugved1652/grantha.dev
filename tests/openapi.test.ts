import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createCatalog, parseSpec } from '@/lib/openapi/catalog';
import { canSend } from '@/lib/playground-policy';
import { prepare, initialDraft } from '@/lib/request';
import { snippet } from '@/lib/snippets';

const origin = 'https://docs.example.test';
const modern = await readFile('tests/fixtures/openapi-32.yaml', 'utf8');

test('OpenAPI 3.2 validates QUERY, custom methods, full queries, named media types and stream items', async () => {
  const { catalog, document } = await parseSpec(modern, [
    'operations: {reportBooks: Report on books}',
  ]);
  const [query, report] = catalog.operations;
  assert.equal(catalog.specVersion, '3.2.1');
  assert.equal(catalog.operations.length, 2);
  assert.equal(catalog.docs?.url, 'https://example.test/help');
  assert.equal(catalog.tagDocs.titles.url, 'https://example.test/catalog');
  assert.equal(query.docs?.description, 'Query syntax');
  assert.equal(query.groupLabel, 'Book titles');
  assert.equal(query.servers[0].name, 'Main catalog');
  assert.equal(report.method, 'REPORT');
  assert.equal(report.title, 'Report on books');
  assert.equal(query.method, 'QUERY');
  assert.equal(query.body?.content[0].examples[0].value, '{"title":"Dune"}');
  assert.equal(
    query.body?.content[0].externalExamples?.[0].url,
    'https://example.test/examples.json'
  );
  assert.equal(query.body?.content[0].schema.fields[0].constraints?.[0].key, 'minLength');
  const response = query.responses[0];
  assert.equal(response.content[0].example, '{"title":"Dune"}\n');
  assert.equal(response.content[0].schema.fields[0].docs?.url, 'https://example.test/book');
  assert.equal(response.headers[0].name, 'X-Count');
  assert.equal(response.links[0].operationId, 'reportBooks');
  assert.match(JSON.stringify(document), /#\/components\/mediaTypes\/BookStream/);
  assert.ok(document.webhooks);
  const request = prepare(query, initialDraft(query), origin);
  assert.equal(request.url, 'https://api.example.test/books?author=Jane+Doe');
  assert.equal(request.body, '{"title":"Dune"}');
  assert.match(snippet(request, 'cURL'), /--request QUERY/);
  assert.match(snippet(prepare(report, initialDraft(report), origin), 'cURL'), /--request REPORT/);
  await assert.rejects(parseSpec(modern.replace('3.2.1', '3.1.1')), /Invalid OpenAPI/);
  await assert.rejects(
    parseSpec(modern.replace('in: querystring', 'in: other')),
    /Invalid OpenAPI/
  );
  await assert.rejects(parseSpec(modern.replace('REPORT:', 'GET:')), /Invalid OpenAPI/);
});

test('documents with only reusable components or incoming webhooks have no outbound requests', async () => {
  for (const content of [
    'paths: {}',
    'components: {schemas: {Foo: {type: integer}}}',
    "webhooks: {ping: {post: {responses: {'200': {description: OK}}}}}",
  ]) {
    const { catalog } = await parseSpec(
      'openapi: 3.1.2\ninfo: {title: Receiver, version: v1}\n' + content
    );
    assert.equal(catalog.operations.length, 0);
  }
});

test('Swagger 2.0 keeps its source and normalizes authentication, fields, payloads and examples', async () => {
  const { catalog, document } = await parseSpec(
    await readFile('tests/fixtures/swagger-2.yaml', 'utf8')
  );
  assert.equal(document.swagger, '2.0');
  assert.equal(document.openapi, undefined);
  assert.ok(document.definitions);
  const [put, upload] = catalog.operations;
  assert.equal(put.auth[0][0].scheme, 'apiKey');
  assert.equal(put.body?.required, true);
  assert.equal(put.responses[0].headers[0].name, 'ETag');
  assert.equal(JSON.parse(put.responses[0].content[0].example).title, 'Dune');
  assert.equal(upload.body?.content[0].schema.fields[0].format, 'binary');
  const draft = initialDraft(put);
  draft.fields = { 'path:id': '7', 'query:fields': 'title,author' };
  draft.secrets = { key: 'private' };
  const request = prepare(put, draft, origin);
  assert.equal(request.url, 'https://library.example.test/api/books/7?fields=title%7Cauthor');
  assert.equal(request.headers['X-API-Key'], 'private');
  assert.equal(JSON.parse(String(request.body)).title, 'Dune');
  assert.doesNotMatch(snippet(prepare(put, draft, origin, true), 'cURL'), /private/);
});

test('serializes path styles, header objects and reserved query values in the wire request', () => {
  const [op] = createCatalog({
    paths: {
      '/{key}/{labels}': {
        get: {
          parameters: [
            {
              name: 'key',
              in: 'path',
              style: 'matrix',
              explode: true,
              schema: { type: 'object' },
              example: { color: 'red/white', size: 4 },
            },
            {
              name: 'labels',
              in: 'path',
              style: 'label',
              explode: true,
              schema: { type: 'array', items: { type: 'string' } },
              example: ['two words', 'last'],
            },
            {
              name: 'filter',
              in: 'header',
              style: 'simple',
              explode: true,
              schema: { type: 'object' },
              example: { color: 'grey', size: 4 },
            },
            {
              name: 'ref',
              in: 'query',
              allowReserved: true,
              schema: { type: 'string' },
              example: 'https://a.org/b?c=d&key=x',
            },
          ],
        },
      },
    },
  }).operations;
  const request = prepare(op, initialDraft(op), origin);
  assert.equal(
    request.url,
    origin + '/;color=red%2Fwhite;size=4/.two%20words.last?ref=https://a.org/b?c%3Dd%26key%3Dx'
  );
  assert.equal(request.headers.filter, 'color=grey,size=4');
  assert.equal(new URL(request.url).searchParams.has('key'), false);
});

test('browser-forbidden methods stay previewable and custom method tokens are shell quoted', () => {
  for (const method of ['Connect', 'TRACE', 'track']) {
    const [op] = createCatalog({
      paths: { '/audit': { additionalOperations: { [method]: {} } } },
    }).operations;
    assert.equal(canSend(op.method, 'live'), false);
    assert.throws(() => prepare(op, initialDraft(op), origin), /unavailable/);
    assert.equal(prepare(op, initialDraft(op), origin, true).method, method);
  }
  assert.match(
    snippet({ method: 'M&TEST', url: origin, headers: {} }, 'cURL'),
    /--request 'M&TEST'/
  );
});

test('models incoming webhooks and callbacks separately from request targets', async () => {
  const { catalog } = await parseSpec(modern);
  assert.equal(catalog.webhooks[0].name, 'bookChanged');
  assert.equal(catalog.webhooks[0].body?.content[0].schema.fields[0].name, 'title');
  assert.equal(catalog.webhooks[0].responses[0].status, '204');
  const spec = {
    openapi: '3.1.1',
    info: { title: 'Events', version: 'v1' },
    paths: {
      '/subscription': {
        post: {
          callbacks: {
            onUpdate: {
              '{$request.body#/callback}': {
                post: {
                  requestBody: {
                    content: {
                      'application/json': {
                        schema: {
                          type: 'object',
                          properties: { id: { type: 'string', example: 'evt_1' } },
                        },
                      },
                    },
                  },
                  responses: { '202': { description: 'Accepted' } },
                },
              },
            },
          },
          responses: { '201': { description: 'Created' } },
        },
      },
    },
  };
  const {
    catalog: { operations },
  } = await parseSpec(JSON.stringify(spec));
  assert.equal(operations.length, 1);
  const [event] = operations[0].callbacks;
  assert.equal(event.pattern, '{$request.body#/callback}');
  assert.equal(event.method, 'POST');
  assert.equal(event.responses[0].description, 'Accepted');
  assert.deepEqual(JSON.parse(event.body?.content[0].example || ''), { id: 'evt_1' });
});

test('OpenAPI 3.2 resolves documentation against $self without redirecting API requests', async () => {
  const source = modern
    .replace('https://example.test/help', 'help')
    .replace('https://example.test/catalog}', '../tags}')
    .replace('https://api.example.test', './test')
    .replace('https://example.test/query', 'guides/query')
    .replace('https://example.test/book', './book')
    .replace('https://example.test/examples.json', 'example.json');
  const { catalog, document } = await parseSpec(source);
  const [query] = catalog.operations;
  assert.equal(catalog.docs?.url, 'https://example.test/catalog/help');
  assert.equal(catalog.tagDocs.titles.url, 'https://example.test/tags');
  assert.equal(query.docs?.url, 'https://example.test/catalog/guides/query');
  assert.equal(
    query.responses[0].content[0].schema.fields[0].docs?.url,
    'https://example.test/catalog/book'
  );
  assert.equal(
    query.body?.content[0].externalExamples?.[0].url,
    'https://example.test/catalog/example.json'
  );
  assert.equal(
    prepare(query, initialDraft(query), origin).url,
    origin + '/test/books?author=Jane+Doe'
  );
  assert.match(JSON.stringify(document), /"url":"guides\/query"/);
  const relative = await parseSpec(
    source.replace('https://example.test/catalog/openapi.yaml', './sub/openapi.yaml')
  );
  assert.equal(relative.catalog.docs?.url, '/sub/help');
  assert.equal(relative.catalog.tagDocs.titles.url, '/tags');
});

test('JSON Schema examples skip forbidden fields and preserve native values in streaming media', async () => {
  const { catalog } = await parseSpec(`openapi: 3.2.1
info: {title: Data, version: '1'}
paths:
  /data:
    get:
      responses:
        '200':
          description: Examples
          content:
            application/json:
              schema:
                type: object
                properties:
                  blocked: false
                  arbitrary: true
                  empty: {type: array, items: false}
                  flexible: {type: array}
                  missing: {type: ['null']}
                  option: {anyOf: [false, {type: integer, const: 7}]}
                  flags: {type: array, items: {type: [boolean, 'null']}}
            application/x-ndjson:
              itemSchema: {type: string, example: hello}
            application/json-seq:
              itemSchema: {type: integer, example: 42}
            text/plain:
              schema: false
`);
  const [body, rows, sequence, never] = catalog.operations[0].responses[0].content;
  assert.equal(body.schema.fields[0].type, 'never');
  assert.equal(body.schema.fields[1].type, 'any');
  assert.equal(body.schema.fields.at(-1)?.type, '(boolean | null)[]');
  assert.deepEqual(JSON.parse(body.example), {
    arbitrary: null,
    empty: [],
    flexible: [],
    missing: null,
    option: 7,
    flags: [false],
  });
  assert.equal(rows.example, '"hello"\n');
  assert.equal(sequence.example, '\x1e42\n');
  assert.equal(never.example, '');
  assert.equal(never.generated, false);
});
