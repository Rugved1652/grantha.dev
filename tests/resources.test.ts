import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseSpec } from '@/lib/openapi/catalog';
import { english, translate } from '@/lib/languages';
import { referenceSections } from '@/lib/navigation';
import { importSpec } from '@/lib/openapi/import';
import { detailAt, resourceGroups } from '@/lib/openapi/resource-pages';
import { mcpActions, mcpRequest } from '@/lib/openapi/mcp';
import { readResources } from '@/lib/openapi/resources';
import { specPreviews } from '@/lib/openapi/previews';
import {
  atPointer,
  pointer,
  pointerKeys,
  localRefs,
  relatedPreview,
  resolvePreviewSchema,
  specRows,
} from '@/lib/openapi/explorer';
import { docUrl } from '@/lib/openapi/links';

const api = { openapi: '3.1.1', info: { title: 'Docs', version: 'v1' } };
const makeSpec = (operation: Record<string, unknown>, extensions: Record<string, unknown> = {}) =>
  JSON.stringify({
    ...api,
    ...extensions,
    paths: { '/demo': { get: { responses: { '200': { description: 'OK' } }, ...operation } } },
  });

test('preserves literal $ref values and property names through import without reading them as files', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'grantha.examples-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const input = join(dir, 'source.json');
  const output = join(dir, 'output.json');
  const payload = {
    $ref: 'https://example.invalid/sample.json',
    nested: { $ref: '#/paths/~1users~1{id}' },
  };
  const spec = makeSpec(
    {
      'x-codeSamples': [{ lang: 'Rust', source: { $ref: 'https://example.test/source.rs' } }],
      responses: {
        default: {
          description: 'OK',
          content: {
            'application/json': {
              example: payload,
              schema: {
                type: 'object',
                properties: {
                  $ref: { type: 'string' },
                  example: { $ref: '#/components/schemas/Example' },
                },
              },
            },
            'text/plain': { examples: { foo: { value: { $ref: '../missing.json' } } } },
          },
        },
      },
    },
    {
      components: { schemas: { Example: { type: 'integer' } } },
      'x-private-format': { $ref: 'literal' },
    }
  );
  await writeFile(input, spec);
  const imported = await importSpec(input, output);
  const { document, catalog } = await parseSpec(await readFile(output, 'utf8'));
  assert.deepEqual(document, JSON.parse(spec));
  assert.deepEqual(imported, catalog);
  const [operation] = catalog.operations;
  const [json, text] = operation.responses[0].content;
  assert.deepEqual(JSON.parse(json.example), payload);
  assert.equal(json.schema.fields[0].name, '$ref');
  assert.equal(json.schema.fields[1].type, 'integer');
  assert.equal(JSON.parse(text.example).$ref, '../missing.json');
  assert.equal(operation.samples[0].link, 'https://example.test/source.rs');
  const broken = spec.replace('#/components/schemas/Example', 'https://example.invalid/schema');
  await assert.rejects(parseSpec(broken));
  await writeFile(input, broken);
  await assert.rejects(importSpec(input, join(dir, 'invalid.json')));
});

test('recognizes SDK and MCP extensions and leaves missing resources out of the menu', async () => {
  const bare = await parseSpec(makeSpec({}));
  assert.deepEqual(
    readResources(bare.document, bare.catalog).pages.map((p) => p.kind),
    ['specification']
  );
  const spec = makeSpec(
    {
      'x-code-samples': [
        { lang: 'Go', source: 'fmt.Println("hello")' },
        { lang: 'Ruby', source: null },
      ],
      'x-mcp': { docs: { hide: true } },
    },
    {
      'x-sdks': {
        Go: {
          package: 'example.com/client',
          repository: 'https://example.com',
          documentation: 'javascript:alert(1)',
        },
      },
      'x-mcp': {
        protocolVersion: '2025-06-18',
        servers: [
          { url: 'https://invalid:secret@example.test' },
          { url: 'https://example.test/mcp' },
        ],
        tools: [
          {
            name: 'find',
            inputSchema: { type: 'object' },
            outputSchema: { $ref: '#/components/schemas/Output' },
          },
        ],
        prompts: [{ name: 'help', arguments: [{ name: 'issue', required: true }] }],
      },
      components: { schemas: { Output: { type: 'integer' } } },
    }
  );
  const { catalog, document } = await parseSpec(spec);
  const resources = readResources(document, catalog, '/hi/v2');
  assert.deepEqual(
    resources.pages.map((p) => p.url),
    ['/hi/v2/specification', '/hi/v2/mcp', '/hi/v2/sdks']
  );
  assert.equal(resources.sdks[0].docs, undefined);
  assert.equal(resources.sdks[0].language, 'Go');
  assert.equal(resources.mcp?.servers.length, 1);
  assert.equal(resources.mcp?.prompts[0].arguments[0].required, true);
  assert.match(resources.mcp?.tools[0].output ?? '', /#\/components\/schemas\/Output/);
  assert.equal(catalog.operations[0].samples.length, 1);
  assert.equal(catalog.operations[0].mcpHidden, true);
  const { catalog: other, document: fallback } = await parseSpec(
    makeSpec({ 'x-codeSamples': [{ lang: 'Swift', source: 'print(1)' }] })
  );
  assert.deepEqual(
    readResources(fallback, other).pages.map((p) => p.kind),
    ['specification', 'sdks']
  );
});

test('explorer covers unfamiliar fields and escapes local JSON pointers with Unicode, tildes and slashes', () => {
  const keys = ['paths', '/team/~名 {id}#', 'get'];
  const id = pointer(...keys);
  const target = { $ref: '#/components/schemas/Record' };
  const document = {
    paths: { [keys[1]]: { get: target } },
    components: { schemas: { Record: { type: 'string' } } },
    'x-unknown': { note: 'secretary' },
  };
  assert.deepEqual(pointerKeys(id), keys);
  assert.equal(atPointer(document, keys), target);
  assert.equal(atPointer(document, ['constructor']), undefined);
  assert.deepEqual(pointerKeys('#/broken/%BA'), []);
  assert.deepEqual(localRefs(target, document), [target.$ref]);
  assert.deepEqual(
    new Set(specRows(document).map((row) => row.section)),
    new Set(['paths', 'components.schemas', 'Extensions'])
  );
  assert.ok(specRows(document).some((row) => row.text.includes('secretary')));
});

test('only HTTP and guide links are rendered from documentation fields', () => {
  for (const value of [
    'javascript:alert(1)',
    'data:text/html,hello',
    '//elsewhere.test',
    '/\\example.test',
    'https://user:secret@test.invalid',
    '/..//test.invalid',
    'file:///tmp/a',
    'ftp://example.org',
    'https:\n//host',
  ])
    assert.equal(docUrl(value), undefined, value);
  assert.equal(docUrl('/guides/auth?q=a#endpoint'), '/guides/auth?q=a#endpoint');
  assert.equal(
    docUrl('other.html', 'https://docs.example.org/api/spec.json'),
    'https://docs.example.org/api/other.html'
  );
});

test('pairs each rendered example with an actual source pointer and scoped destination', async () => {
  const input = {
    ...api,
    paths: {
      '/orders/{id}': {
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        get: {
          operationId: 'getOrder',
          security: [{ key: [] }],
          responses: {
            200: {
              description: 'OK',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/Order' } } },
            },
          },
          'x-codeSamples': [{ lang: 'Go' }, { lang: 'TypeScript', source: 'client.getOrder()' }],
        },
        delete: { operationId: 'removeOrder', responses: { 204: { description: 'Deleted' } } },
      },
    },
    components: {
      schemas: { Order: { type: 'object', properties: { id: { type: 'string' } } } },
      securitySchemes: { key: { type: 'apiKey', name: 'X-Key', in: 'header' } },
    },
    webhooks: { 'order.placed': { post: { responses: { 204: { description: 'Accepted' } } } } },
    'x-sdks': { Go: { name: 'orders' } },
    'x-websockets': [
      { name: 'skip', url: 'https://bad.example.test' },
      { name: 'updates', url: 'wss://example.test/orders' },
    ],
    'x-mcp': { tools: [{ name: 'hidden', docs: { hide: true } }, { name: 'getOrder' }] },
  };
  const { document, catalog } = await parseSpec(JSON.stringify(input));
  const prefix = '/fr/v2';
  for (const op of catalog.operations) op.url = prefix + op.url;
  const items = specPreviews(
    document,
    catalog,
    readResources(document, catalog, prefix),
    prefix + '/reference'
  );
  const entry = (id: string) => items.find((view) => view.id === id);
  assert.equal(new Set(items.map((view) => view.id)).size, items.length);
  for (const view of items) {
    assert.notEqual(atPointer(document, pointerKeys(view.id)), undefined, view.id);
    if (view.href) assert.ok(view.href.startsWith(prefix + '/'), view.href);
  }
  const path = pointer('paths', '/orders/{id}');
  assert.equal(
    relatedPreview(items, path + '/delete/responses/204')?.href,
    prefix + '/reference/remove-order'
  );
  assert.equal(relatedPreview(items, path)?.label, 'getOrder');
  assert.equal(
    relatedPreview(items, path + '/get/x-codeSamples/1/source')?.href,
    prefix + '/reference/sdks/samples/get-order'
  );
  assert.equal(entry('#/x-sdks/Go')?.href, prefix + '/reference/sdks/orders');
  assert.equal(entry('#/components/schemas/Order')?.href, prefix + '/reference/get-order');
  assert.equal(entry('#/components/securitySchemes/key')?.href, prefix + '/reference/get-order');
  assert.equal(entry('#/webhooks/order.placed/post')?.href, prefix + '/reference#webhooks');
  assert.equal(entry('#/x-websockets/1')?.href, prefix + '/reference/websockets/updates');
  assert.equal(entry('#/x-mcp/tools/0'), undefined);
  const tool = entry('#/x-mcp/tools/1');
  assert.ok(tool && 'entry' in tool);
  assert.equal(tool.endpoint?.url, prefix + '/reference/get-order');
  assert.equal(tool.href, prefix + '/reference/mcp/tools/get-order');
  assert.equal(relatedPreview(items, '#/x-unrecognized'), undefined);
  assert.deepEqual(document, input);
});

test('keeps the preview specific to each API, including Swagger and a spec without operations', async () => {
  const preview = async (source: unknown) => {
    const { document, catalog } = await parseSpec(JSON.stringify(source));
    return specPreviews(document, catalog, readResources(document, catalog), '/reference');
  };
  const simple = await preview({ ...api, paths: {}, 'x-widget': { anything: true } });
  assert.deepEqual(
    simple.map((item) => item.id),
    ['#/info']
  );
  const legacy = await preview({
    swagger: '2.0',
    info: api.info,
    paths: { '/tasks': { get: { responses: { 200: { description: 'Tasks' } } } } },
    definitions: { Task: { type: 'string' } },
    securityDefinitions: { basic: { type: 'basic' } },
  });
  assert.deepEqual(
    legacy.map((item) => item.id),
    ['#/paths/~1tasks/get', '#/securityDefinitions/basic', '#/definitions/Task', '#/info']
  );
  const modern = await preview({
    openapi: '3.2.0',
    info: api.info,
    paths: {
      '/tasks': {
        additionalOperations: { REPORT: { responses: { 200: { description: 'Tasks' } } } },
      },
    },
  });
  assert.equal(modern[0].id, '#/paths/~1tasks/additionalOperations/REPORT');
});

test('distinguishes paths that share an operation, callback and code sample', async () => {
  const shared = { $ref: '#/components/pathItems/Shared' };
  const callback = '{$request.body#/notify}';
  const responses = { 204: { description: 'Accepted' } };
  const post = {
    responses,
    callbacks: { changed: { $ref: '#/components/callbacks/Changed' } },
    'x-codeSamples': [{ lang: 'Go', source: 'send()' }],
  };
  const input = {
    ...api,
    paths: { '/account': shared, '/order': shared },
    components: {
      pathItems: { Shared: { post } },
      callbacks: { Changed: { [callback]: { post: { responses } } } },
    },
  };
  const { document, catalog } = await parseSpec(JSON.stringify(input));
  const items = specPreviews(document, catalog, readResources(document, catalog), '/reference');
  assert.equal(new Set(items.map(({ id }) => id)).size, items.length);
  const source = '#/components/pathItems/Shared/post';
  assert.equal(relatedPreview(items, source)?.id, '#/paths/~1account/post');
  for (const op of catalog.operations) {
    const id = pointer('paths', op.path, 'post');
    assert.equal(relatedPreview(items, id)?.source, source);
    assert.equal(
      relatedPreview(items, id + '/x-codeSamples/0')?.source,
      source + '/x-codeSamples/0'
    );
    const view = relatedPreview(
      items,
      pointer('paths', op.path, 'post', 'callbacks', 'changed', callback, 'post')
    );
    assert.equal(view?.source, pointer('components', 'callbacks', 'Changed', callback, 'post'));
    assert.equal(view?.href, op.url + '#callbacks');
    assert.notEqual(atPointer(document, pointerKeys(view.source)), undefined);
  }
});

test('resolves local references within schema previews without following example data or changing the spec', () => {
  const ref = { $ref: '#/components/schemas/Item' };
  const schema = {
    type: 'object',
    example: ref,
    properties: { parent: ref, state: { $ref: '#/components/schemas/State' } },
  };
  const doc = {
    components: { schemas: { Item: schema, State: { type: 'string', enum: ['ok', 'waiting'] } } },
  };
  const original = JSON.stringify(doc);
  const fields = resolvePreviewSchema(schema, doc) as typeof schema;
  assert.deepEqual(fields.example, ref);
  assert.equal(atPointer(fields, ['properties', 'parent', 'type']), 'object');
  assert.equal(atPointer(fields, ['properties', 'state', 'enum', '0']), 'ok');
  assert.equal(JSON.stringify(doc), original);
});

test('generates unique, scoped links and message schemas for replacement documents', async () => {
  const { document, catalog } = await parseSpec(
    makeSpec(
      {
        operationId: 'findBook',
        'x-code-samples': [{ lang: 'Go', source: 'client.FindBook()' }],
      },
      {
        'x-sdks': {
          Go: { name: 'catalog', operationId: 'findBook' },
          Rust: { name: 'catalog', operationId: 'findBook' },
        },
        'x-websockets': [
          { name: 'bad', url: 'https://invalid.example' },
          {
            name: 'checkOut',
            title: 'Loans',
            url: '/live',
            messages: [
              { title: 'Skip' },
              { title: 'Loan', schema: { $ref: '#/components/schemas/Loan' } },
            ],
            incomingSchema: { $ref: '#/components/schemas/Receipt' },
            incoming: { ok: true },
          },
          { name: 'check-out', url: 'wss://books.example.test/events' },
          { name: '書籍', url: '/titles' },
        ],
        'x-mcp': { tools: [{ name: 'hidden', docs: { hide: true } }, { name: 'findBook' }] },
        components: {
          schemas: {
            Loan: {
              type: 'object',
              properties: { code: { type: 'string', example: 'A1' } },
              required: ['code'],
            },
            Receipt: { type: 'object', properties: { ok: { type: 'boolean', readOnly: true } } },
          },
        },
      }
    )
  );
  const resources = readResources(document, catalog, '/en/v3');
  const { details, channels } = resources;
  assert.deepEqual(
    details.map((detail) => detail.url),
    [
      'sdks/catalog',
      'sdks/catalog-2',
      'sdks/samples/find-book',
      'mcp/tools/find-book',
      'websockets/check-out',
      'websockets/check-out-2',
      'websockets/' + encodeURIComponent('書籍'),
    ].map((path) => '/en/v3/reference/' + path)
  );
  assert.equal(detailAt(details, ['websockets', encodeURIComponent('書籍')]), details.at(-1));
  assert.equal(detailAt(details, ['websockets', '書籍']), details.at(-1));
  assert.equal(detailAt(details, ['websockets', 'check-out', 'extra']), undefined);
  assert.equal(detailAt(details, ['mcp', 'tools', 'hidden']), undefined);
  assert.equal(new Set(details.map((item) => item.key)).size, details.length);
  assert.equal(
    resourceGroups(resources.pages, details).flatMap((p) => p.children).length,
    details.length
  );
  assert.equal(resources.sdks[0].operationId, catalog.operations[0].id);
  assert.equal(channels[0].index, 1);
  const message = channels[0].messages[0];
  assert.equal(message.sourceIndex, 1);
  assert.equal(message.schema?.fields[0].required, true);
  assert.deepEqual(JSON.parse(message.json), { code: 'A1' });
  assert.equal(channels[0].incomingSchema?.fields[0].name, 'ok');
  assert.deepEqual(readResources({}, { ...catalog, operations: [] }).details, []);
});

test('builds JSON-RPC for each declared tool, prompt and resource without demo identifiers', async () => {
  const { document, catalog } = await parseSpec(
    makeSpec(
      {},
      {
        components: {
          schemas: {
            Args: {
              type: 'object',
              properties: {
                count: { type: 'integer', example: 4 },
                archived: { type: 'boolean', default: false },
                filters: {
                  type: 'object',
                  properties: { genre: { type: 'string', example: 'history' } },
                },
              },
            },
          },
        },
        'x-mcp': {
          tools: [
            { name: 'findBook', inputSchema: { $ref: '#/components/schemas/Args' } },
            {
              name: 'byIsbn',
              inputSchema: {
                type: 'object',
                properties: {
                  isbn: { type: 'string', title: 'ISBN', examples: ['123'] },
                  format: { type: 'string', enum: ['print', 'ebook'] },
                },
                required: ['isbn'],
              },
            },
          ],
          resources: [{ name: 'books', uri: 'library://books' }],
          prompts: [
            {
              name: 'recommend',
              arguments: [{ name: 'genre', required: true, example: 'fiction' }],
            },
          ],
        },
      }
    )
  );
  const { mcp } = readResources(document, catalog);
  assert.ok(mcp);
  const actions = mcpActions(mcp, document);
  assert.equal(actions[0].json, true);
  assert.deepEqual(mcpRequest(actions[0], JSON.parse(actions[0].initial)), {
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: {
      name: 'findBook',
      arguments: { count: 4, archived: false, filters: { genre: 'history' } },
    },
  });
  assert.equal(actions[1].json, false);
  assert.equal(actions[1].fields[0].label, 'ISBN');
  assert.deepEqual(actions[1].fields[1].choices, ['print', 'ebook']);
  assert.deepEqual(JSON.parse(actions[1].initial), { isbn: '123' });
  assert.deepEqual(mcpRequest(actions[2], {}).params, { uri: 'library://books' });
  assert.deepEqual(mcpRequest(actions[3], JSON.parse(actions[3].initial)).params, {
    name: 'recommend',
    arguments: { genre: 'fiction' },
  });
  assert.deepEqual(
    actions.slice(4).map((action) => action.method),
    ['tools/list', 'resources/list', 'prompts/list']
  );
  assert.deepEqual(mcpRequest(actions[4], { ignored: true }).params, {});
});

test('builds only the reference topics provided by this spec, with separate client and example links', async () => {
  const { catalog, document } = await parseSpec(
    makeSpec(
      {
        operationId: 'reserve',
        tags: ['Library'],
        'x-codeSamples': [{ lang: 'Python', source: 'library.reserve()' }],
      },
      {
        'x-websockets': [{ name: 'loans', url: 'wss://stream.example.org' }],
        'x-mcp': {
          tools: [{ name: 'private', docs: { hide: true } }],
          prompts: [{ name: 'recommend' }],
        },
        'x-sdks': [{ name: 'book-client', language: 'Python' }],
      }
    )
  );
  const prefix = '/fr/v2';
  const { pages, details } = readResources(document, catalog, prefix);
  const endpoints = catalog.operations.map((op) => ({ ...op, url: prefix + op.url }));
  const sections = referenceSections(
    endpoints,
    resourceGroups(pages, details),
    prefix,
    translate({ Channels: 'Canaux', Clients: 'Bibliothèques' })
  );
  assert.deepEqual(
    sections.map(({ url, groups }) => [
      url,
      groups.map((group) => [group.name, group.items.map((item) => item.badge)]),
    ]),
    [
      ['/fr/v2/reference', [['Library', ['GET']]]],
      ['/fr/v2/websockets', [['Canaux', ['WS']]]],
      ['/fr/v2/mcp', [['Prompts', ['PROMPT']]]],
      [
        '/fr/v2/sdks',
        [
          ['Bibliothèques', ['PY']],
          ['Code examples', ['GET']],
        ],
      ],
    ]
  );
  assert.deepEqual(
    sections.flatMap((section) =>
      section.groups.flatMap(({ items }) => items.map((item) => item.url))
    ),
    [
      'reserve',
      'websockets/loans',
      'mcp/prompts/recommend',
      'sdks/book-client',
      'sdks/samples/reserve',
    ].map((slug) => prefix + '/reference/' + slug)
  );
  const empty = readResources({}, { ...catalog, operations: [] });
  assert.deepEqual(referenceSections([], resourceGroups(empty.pages, []), '', english), []);
  const server = readResources(
    { 'x-mcp': { servers: [{ url: '/demo' }] } },
    { ...catalog, operations: [] }
  );
  assert.deepEqual(referenceSections([], resourceGroups(server.pages, []), '', english), [
    { title: 'MCP reference', url: '/mcp', groups: [] },
  ]);
});

test('comparison specs keep every cross-reference inside their own preview', async () => {
  const { document, catalog } = await parseSpec(
    makeSpec(
      {
        operationId: 'reserve',
        'x-codeSamples': [{ lang: 'Java', source: 'client.reserve();' }],
      },
      {
        'x-websockets': [{ name: 'updates', url: 'wss://events.example.org' }],
        'x-mcp': { tools: [{ name: 'reserve' }] },
      }
    )
  );
  const previews = specPreviews(document, catalog, readResources(document, catalog));
  assert.ok(previews.every((item) => !item.href));
  const linked = previews.flatMap((item) =>
    'routes' in item ? item.routes : 'endpoint' in item && item.endpoint ? [item.endpoint] : []
  );
  assert.equal(linked.length, 3);
  assert.ok(linked.every((endpoint) => endpoint.url === '#preview/paths/~1demo/get'));
});
