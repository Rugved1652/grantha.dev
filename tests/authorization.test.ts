import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { authTargets, authorizedDraft, credentialKey, scopeFor } from '@/lib/authorization';
import { initialDraft, prepare } from '@/lib/request';
import { createCatalog, parseSpec } from '@/lib/openapi/catalog';
import { languages, snippet } from '@/lib/snippets';

const origin = 'https://docs.example.test';
const { catalog } = await parseSpec(await readFile('examples/grantha.yaml', 'utf8'));
const webhooks = catalog.operations.find(({ id }) => id === 'listWebhooks')!;
const events = catalog.operations.find(({ id }) => id === 'listEvents')!;
const scope = scopeFor('/sandbox', origin);
const bearer = webhooks.auth[0][0];
const key = webhooks.auth[1][0];
const saved = new Map([[credentialKey(scope, key), 'test-value']]);

test('deduplicates authorization schemes and isolates by server and placement', () => {
  const targets = authTargets(catalog.operations);
  assert.equal(targets.length, 1);
  assert.deepEqual(
    targets[0].schemes.map((item) => item.id),
    ['bearerAuth', 'apiKey']
  );
  assert.equal(scope, 'https://docs.example.test/sandbox');
  assert.equal(scopeFor('file:///doc', origin), '');
  assert.equal(scopeFor('https://u:p@example.test/', origin), '');
  assert.equal(scopeFor('https://example.test/path#hash', origin), 'https://example.test/path');
  assert.notEqual(credentialKey(scope, key), credentialKey(scope, { ...key, location: 'query' }));
  assert.notEqual(credentialKey(scope, key), credentialKey(scope, { ...key, name: 'X-Other' }));
  assert.notEqual(credentialKey(scope, key), credentialKey(scope, bearer));
  const draft = initialDraft(webhooks);
  const { request } = authorizedDraft(webhooks, draft, scope, saved);
  assert.equal(request.auth, 1);
  assert.equal(prepare(webhooks, request, origin).headers['X-API-Key'], 'test-value');
  for (const other of [
    '',
    scope + '/other',
    scopeFor('/sandbox', 'https://production.example.test'),
  ]) {
    const hidden = authorizedDraft(webhooks, draft, other, saved).request;
    assert.throws(() => prepare(webhooks, hidden, origin), /credentials/);
  }
  assert.deepEqual(draft.secrets, {});
});

test('local edits never mutate saved keys, and public operations stay anonymous', () => {
  const local = initialDraft(webhooks);
  local.auth = 1;
  local.secrets.apiKey = 'one-off';
  assert.equal(authorizedDraft(webhooks, local, scope, saved).request.secrets.apiKey, 'one-off');
  local.secrets.apiKey = '';
  assert.equal(authorizedDraft(webhooks, local, scope, saved).request.secrets.apiKey, '');
  assert.equal(saved.get(credentialKey(scope, key)), 'test-value');
  for (const op of [catalog.operations[0], events]) {
    const { request } = authorizedDraft(op, initialDraft(op), scope, saved);
    assert.deepEqual(prepare(op, request, origin).headers, {});
  }
  const optional = initialDraft(events);
  optional.auth = 2;
  optional.selectedAuth = true;
  const { request } = authorizedDraft(events, optional, scope, saved);
  assert.equal(prepare(events, request, origin).headers['X-API-Key'], 'test-value');
});

test('uses a complete auth alternative and redacts each credential in code', () => {
  const [op] = createCatalog({
    security: [{ header: [], query: [] }, { login: [] }],
    components: {
      securitySchemes: {
        header: { type: 'apiKey', name: 'X-Docs-Key', in: 'header' },
        query: { type: 'apiKey', name: 'docs', in: 'query' },
        login: { type: 'http', scheme: 'basic' },
      },
    },
    paths: { '/catalog': { get: {} } },
  }).operations;
  const store = new Map([
    [credentialKey(scope, op.auth[0][0]), 'sample-header'],
    [credentialKey(scope, op.auth[1][0]), 'sample:basic'],
  ]);
  const draft = initialDraft(op);
  const basic = authorizedDraft(op, draft, scope, store).request;
  assert.equal(basic.auth, 1);
  assert.equal(prepare(op, basic, origin).headers.Authorization, 'Basic ' + btoa('sample:basic'));
  store.set(credentialKey(scope, op.auth[0][1]), 'sample-query');
  const both = authorizedDraft(op, draft, scope, store).request;
  assert.equal(both.auth, 0);
  const prepared = prepare(op, both, origin);
  assert.equal(prepared.headers['X-Docs-Key'], 'sample-header');
  assert.equal(new URL(prepared.url).searchParams.get('docs'), 'sample-query');
  for (const auth of [both, basic]) {
    for (const language of languages) {
      const example = snippet(prepare(op, auth, origin, true), language);
      assert.ok(!example.includes('sample') && !example.includes(btoa('sample:basic')));
    }
  }
});

test('keeps duplicate key parameters out of normal fields and snippet previews', () => {
  const [op] = createCatalog({
    security: [{ header: [], query: [] }],
    components: {
      securitySchemes: {
        header: { type: 'apiKey', name: 'X-Docs-Key', in: 'header' },
        query: { type: 'apiKey', name: 'key', in: 'query' },
      },
    },
    paths: {
      '/items': {
        get: {
          parameters: [
            { in: 'header', name: 'x-docs-key', example: 'example-one' },
            { in: 'query', name: 'key', example: 'example-two' },
            { in: 'query', name: 'type', example: 'order' },
          ],
        },
      },
    },
  }).operations;
  assert.deepEqual(
    op.parameters.map((param) => param.name),
    ['type']
  );
  const curl = snippet(prepare(op, initialDraft(op), origin, true), 'cURL');
  assert.doesNotMatch(curl, /example-(one|two)/);
  assert.match(curl, /type=order/);
});

test('encodes UTF-8 Basic credentials and accepts pasted bearer prefixes', () => {
  const [op] = createCatalog({
    components: { securitySchemes: { basic: { type: 'http', scheme: 'basic' } } },
    paths: { '/protected': { get: { security: [{ basic: [] }] } } },
  }).operations;
  const draft = initialDraft(op);
  draft.secrets.basic = 'no-colon';
  assert.throws(() => prepare(op, draft, origin), /username:password/);
  draft.secrets.basic = 'demo:例子';
  assert.equal(
    prepare(op, draft, origin).headers.Authorization,
    'Basic ' + Buffer.from(draft.secrets.basic).toString('base64')
  );
  const token = initialDraft(webhooks);
  token.secrets.bearerAuth = 'Bearer grantha_demo';
  assert.equal(prepare(webhooks, token, origin).headers.Authorization, 'Bearer grantha_demo');
});
