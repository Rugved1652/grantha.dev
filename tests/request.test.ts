import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createCatalog, parseSpec } from '@/lib/openapi/catalog';
import { canSend } from '@/lib/playground-policy';
import { initialDraft, prepare } from '@/lib/request';
import { languages, snippet } from '@/lib/snippets';
import { handleDemo } from '@/lib/demo/handler';

const origin = 'https://docs.example.test';
const { catalog } = await parseSpec(await readFile('examples/grantha.yaml', 'utf8'));
const [users, create, get] = catalog.operations;

test('builds safe encoded paths and query strings without empty optional parameters', () => {
  const draft = initialDraft(users);
  assert.equal(prepare(users, draft, origin).url, origin + '/sandbox/v1/users?limit=10');
  draft.fields['query:cursor'] = 'a?+b &c';
  assert.equal(
    prepare(users, draft, origin).url,
    origin + '/sandbox/v1/users?limit=10&cursor=a%3F%2Bb+%26c'
  );
  const byId = initialDraft(get);
  byId.fields['path:user_id'] = 'a/b?c#d';
  assert.equal(prepare(get, byId, origin).url, origin + '/sandbox/v1/users/a%2Fb%3Fc%23d');
  byId.fields['path:user_id'] = '';
  assert.throws(() => prepare(get, byId, origin), /user_id/);
});

test('prepares JSON and shell-quoted snippets, rejects broken JSON', () => {
  const draft = initialDraft(create);
  draft.body = JSON.stringify({ name: "O'Neill" });
  const request = prepare(create, draft, origin);
  assert.equal(request.method, 'POST');
  assert.equal(request.headers['Content-Type'], 'application/json');
  assert.equal(request.body, draft.body);
  assert.ok(snippet(request, 'cURL').includes("O'\\''Neill"));
  draft.body = '{';
  assert.throws(() => prepare(create, draft, origin), /valid JSON/);
});

test('applies repeated query arrays, deep objects, headers and combined auth while redacting snippets', () => {
  const [op] = createCatalog({
    info: { title: 'Example' },
    paths: {
      '/widgets': {
        get: {
          parameters: [
            {
              in: 'query',
              name: 'colors',
              schema: { type: 'array', items: { type: 'string' } },
              example: ['red', 'blue'],
            },
            {
              in: 'query',
              name: 'filter',
              style: 'deepObject',
              schema: { type: 'object' },
              example: { page: 2 },
            },
            { in: 'header', name: 'X-Region', schema: { type: 'string', default: 'east' } },
          ],
          security: [{ token: [], key: [] }, { login: [] }],
        },
      },
    },
    components: {
      securitySchemes: {
        token: { type: 'http', scheme: 'bearer' },
        key: { type: 'apiKey', in: 'query', name: 'api_key' },
        login: { type: 'http', scheme: 'basic' },
      },
    },
  }).operations;
  const draft = initialDraft(op);
  assert.throws(() => prepare(op, draft, origin), /credentials/);
  draft.secrets = { token: 'test-access', key: 'test-key', login: 'demo:demo' };
  const request = prepare(op, draft, origin);
  const query = new URL(request.url).searchParams;
  assert.deepEqual(query.getAll('colors'), ['red', 'blue']);
  assert.equal(query.get('filter[page]'), '2');
  assert.equal(query.get('api_key'), 'test-key');
  assert.equal(request.headers.Authorization, 'Bearer test-access');
  assert.equal(request.headers['X-Region'], 'east');
  for (const language of languages) {
    const value = snippet(prepare(op, draft, origin, true), language);
    assert.doesNotMatch(value, /test-key|test-access/);
  }
  draft.auth = 1;
  assert.equal(prepare(op, draft, origin).headers.Authorization, 'Basic ' + btoa('demo:demo'));
});

test('every demo operation has a successful, executable request and documented response status', async () => {
  for (const op of catalog.operations) {
    const draft = initialDraft(op);
    draft.secrets.bearerAuth = 'grantha_demo';
    const { url, ...init } = prepare(op, draft, origin);
    const path = new URL(url).pathname.split('/').slice(3);
    const response = await handleDemo(new Request(url, init), path);
    assert.ok(response.ok, op.id + ' failed with ' + response.status);
    assert.ok(
      op.responses.some((item) => item.status === String(response.status)),
      op.id
    );
    if (response.status === 204) assert.equal(await response.text(), '');
    else assert.ok(await response.json());
  }
});

test('prepares multipart and binary uploads and keeps file contents out of snippets', () => {
  const [upload] = createCatalog({
    paths: {
      '/upload': {
        post: {
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['file'],
                  properties: {
                    file: { type: 'string', format: 'binary' },
                    title: { type: 'string', example: 'Document' },
                  },
                },
              },
              'application/octet-stream': { schema: { type: 'string', format: 'binary' } },
            },
          },
        },
      },
    },
  }).operations;
  const draft = initialDraft(upload);
  assert.throws(() => prepare(upload, draft, origin), /file/);
  draft.files.file = new File(['private contents'], 'personal.txt');
  const request = prepare(upload, draft, origin);
  assert.ok(request.body instanceof FormData);
  assert.equal(request.body.get('title'), 'Document');
  assert.ok(request.body.get('file') instanceof File);
  assert.equal(request.headers['Content-Type'], undefined);
  assert.match(snippet(request, 'cURL'), /--form 'file=@upload.bin'/);
  for (const language of languages)
    assert.doesNotMatch(snippet(request, language), /private contents|personal.txt/);
  draft.content = 1;
  draft.files.body = draft.files.file;
  const binary = prepare(upload, draft, origin);
  assert.equal(binary.headers['Content-Type'], 'application/octet-stream');
  assert.equal(binary.body, draft.files.file);
  assert.match(snippet(binary, 'cURL'), /--data-binary @upload.bin/);
});

test('selects server variables from the declared enum and applies operation-level overrides', () => {
  const [op] = createCatalog({
    servers: [{ url: 'https://default.example.test' }],
    paths: {
      '/v1': {
        get: {
          servers: [
            {
              url: 'https://{region}.example.test',
              variables: {
                region: { default: 'us', enum: ['us', 'eu'] },
              },
            },
          ],
        },
      },
    },
  }).operations;
  const draft = initialDraft(op);
  draft.variables.region = 'eu';
  assert.equal(prepare(op, draft, origin).url, 'https://eu.example.test/v1');
  draft.variables.region = 'other';
  assert.equal(prepare(op, draft, origin).url, 'https://us.example.test/v1');
});

test('limits the playground to the configured methods and leaves previews available', () => {
  for (const method of ['GET', 'HEAD', 'OPTIONS', 'POST', 'PUT', 'PATCH', 'DELETE']) {
    assert.equal(canSend(method, 'live'), true);
    assert.equal(canSend(method, 'read-only'), ['GET', 'HEAD', 'OPTIONS'].includes(method));
    assert.equal(canSend(method, 'preview'), false);
  }
  assert.equal(canSend('TRACE', 'live'), false);
  assert.equal(canSend('GET', 'invalid'), false);
  assert.match(
    snippet(prepare(create, initialDraft(create), origin, true), 'cURL'),
    /curl --request POST/
  );
});
