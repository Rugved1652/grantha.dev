import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseSpec } from '@/lib/openapi/catalog';
import { importSpec } from '@/lib/openapi/import';
import { readResources } from '@/lib/openapi/resources';
import { atPointer, pointer, pointerKeys, localRefs, specRows } from '@/lib/openapi/explorer';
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
    ['/hi/v2/specification', '/hi/v2/sdks', '/hi/v2/mcp']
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
