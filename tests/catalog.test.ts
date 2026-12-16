import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseSpec } from '@/lib/openapi/catalog';
import { importSpec } from '@/lib/openapi/import';
import { operationIndex, toMarkdown } from '@/lib/reference';

const spec = await readFile('examples/grantha.yaml', 'utf8');
const temp = async () => mkdtemp(join(tmpdir(), 'grantha.dev-'));

test('preserves the public spec and resolves references for HTML, MDX, and request forms', async () => {
  const { catalog, document } = await parseSpec(spec);
  assert.equal(catalog.operations.length, 13);
  assert.equal(catalog.operations[0].url, '/reference/list-users');
  assert.match(JSON.stringify(document), /\$ref/);
  const [list, create, get] = catalog.operations;
  assert.deepEqual(list.parameters[2].choices, ['active', 'inactive', 'invited']);
  assert.equal(list.responses[0].content[0].schema.fields[0].fields[0].name, 'id');
  assert.equal(get.parameters[0].initial, 'usr_01HQ8X');
  assert.equal(create.body?.required, true);
  assert.deepEqual(JSON.parse(create.body?.content[0].example ?? ''), {
    name: 'Sam Rivera',
    email: 'sam@example.com',
  });
  assert.match(toMarkdown(list), /GET \/v1\/users/);
  assert.match(toMarkdown(list), /Values active, inactive, invited/);
});

test('resolves Unicode operation IDs in metadata and encoded page parameters', async () => {
  const { catalog } = await parseSpec(
    spec.replaceAll('operationId: listUsers', 'operationId: 書籍一覧')
  );
  const { operations } = catalog;
  const slug = '書籍一覧';
  assert.equal(operations[0].url, '/reference/' + encodeURIComponent(slug));
  assert.equal(operationIndex(operations, slug), 0);
  assert.equal(operationIndex(operations, encodeURIComponent(slug)), 0);
  assert.equal(operationIndex(operations, 'missing'), -1);
});

test('imports a split OpenAPI 3.0 contract as a self-contained JSON document', async (t) => {
  const directory = await temp();
  t.after(() => rm(directory, { recursive: true, force: true }));
  const target = join(directory, 'openapi.json');
  const path = 'tests/fixtures/books/openapi.yaml';
  const catalog = await importSpec(path, target);
  assert.equal(catalog.title, 'Library API');
  const raw = await readFile(target, 'utf8');
  assert.doesNotMatch(raw, /\.\/book.yaml/);
  assert.match(raw, /~1books~1%7Bisbn%7D/);
  assert.deepEqual((await parseSpec(raw)).catalog, catalog);
  await assert.rejects(importSpec(path, target), /EEXIST/);
  const [get, put] = catalog.operations;
  assert.equal(get.slug, 'find-book');
  assert.equal(put.slug, 'find-book-2');
  assert.equal(get.servers[0].url, 'https://us.example.test/api/');
  assert.deepEqual(
    get.parameters.map((p) => p.name),
    ['isbn', 'edition', 'include', 'X-Language']
  );
  assert.equal(get.parameters[1].initial, '2');
  assert.equal(get.auth.length, 2);
  assert.equal(put.auth.length, 0);
  assert.deepEqual(JSON.parse(get.responses[0].content[0].example), {
    title: 'The Glass City',
    id: 12,
  });
  assert.deepEqual(JSON.parse(put.body?.content[0].example ?? ''), {
    title: 'The Glass City',
    owner: 'Administrator',
  });
});

test('rejects invalid versions, missing paths, duplicate ids, bad references and external files', async (t) => {
  await assert.rejects(parseSpec('openapi: 2.0'), /OpenAPI 3/);
  await assert.rejects(
    parseSpec('openapi: 3.1.0\ninfo: {title: Test, version: v1}'),
    /Invalid OpenAPI/
  );
  await assert.rejects(
    parseSpec('openapi: 3.0.4\ninfo: {title: Test, version: v1}\ncomponents: {}'),
    /Invalid OpenAPI/
  );
  await assert.rejects(
    parseSpec(spec.replace('operationId: createUser', 'operationId: listUsers')),
    /Duplicate operationId/
  );
  await assert.rejects(
    parseSpec(spec.replace('#/components/schemas/Status', '#/components/schemas/Missing'))
  );
  const external = await readFile('tests/fixtures/books/openapi.yaml', 'utf8');
  await assert.rejects(parseSpec(external));
  const directory = await temp();
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, 'openapi.yaml');
  await writeFile(path, external.replaceAll('./book.yaml', '../outside.yaml'));
  await assert.rejects(importSpec(path, join(directory, 'openapi.json')));
  await writeFile(path, external.replaceAll('./book.yaml', 'https://example.invalid/book.yaml'));
  await assert.rejects(importSpec(path, join(directory, 'openapi.json')));
});

test('renders a bounded model for recursive schemas and allOf inheritance', async () => {
  const { catalog } = await parseSpec(`openapi: 3.1.0
info: {title: Tree, version: v1}
paths:
  /nodes:
    get:
      responses:
        '200':
          description: Root node
          content:
            application/json:
              schema: {$ref: '#/components/schemas/Node'}
components:
  schemas:
    Node:
      allOf:
        - type: object
          properties:
            name: {type: string, example: Cedar}
        - type: object
          properties:
            children:
              type: array
              items: {$ref: '#/components/schemas/Node'}
`);
  const op = catalog.operations[0];
  assert.equal(op.slug, 'get-nodes');
  assert.equal(op.servers[0].url, '/');
  assert.match(op.responses[0].content[0].example, /Cedar/);
  assert.ok(JSON.stringify(op).length < 50000);
});
