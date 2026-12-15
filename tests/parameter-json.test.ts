import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCatalog } from '@/lib/openapi/catalog';
import { jsonPreview } from '@/lib/json-preview';
import { parameterJson } from '@/lib/parameter-json';
import { initialDraft } from '@/lib/request';

const [operation] = createCatalog({
  info: { title: 'Orders' },
  paths: {
    '/orders': {
      get: {
        parameters: [
          { in: 'query', name: 'code', schema: { type: 'string' }, example: '001' },
          { in: 'query', name: 'limit', schema: { type: 'integer', default: 0 } },
          { in: 'query', name: 'cost', schema: { type: 'number' } },
          { in: 'query', name: 'withTax', schema: { type: 'boolean', examples: [false] } },
          { in: 'query', name: 'ids', schema: { type: 'array', items: { type: 'integer' } } },
          { in: 'query', name: 'filter', schema: { type: 'object' } },
          { in: 'query', name: 'region"', schema: { type: 'string' } },
          { in: 'query', name: 'cursor', schema: { type: 'string' } },
        ],
      },
    },
  },
}).operations;

test('uses OpenAPI types for parameter JSON and omits empty optional inputs', () => {
  const draft = initialDraft(operation);
  assert.equal(operation.parameters[0].exampleValue, '001');
  assert.equal(operation.parameters[3].exampleValue, 'false');
  const text = parameterJson(operation.parameters, {
    ...draft.fields,
    'query:cost': '1.5e2',
    'query:region"': 'a\t"b',
    'query:ids': '4, 8, 16',
    'query:filter': '{"isActive":true}',
  });
  assert.deepEqual(JSON.parse(text), {
    code: '001',
    limit: 0,
    cost: 150,
    withTax: false,
    ids: [4, 8, 16],
    filter: { isActive: true },
    'region"': 'a\t"b',
  });
});

test('preserves large numeric tokens and displays partially edited input as JSON strings', () => {
  const text = parameterJson(operation.parameters, {
    'query:limit': '9223372036854775807',
    'query:ids': '[9007199254740993,0]',
    'query:filter': '{"since":',
    'query:cost': '3.',
    'query:withTax': 'f',
  });
  const { pretty, error } = jsonPreview(text);
  assert.equal(error, undefined);
  assert.match(pretty ?? '', /9223372036854775807/);
  assert.match(pretty ?? '', /9007199254740993/);
  const data = JSON.parse(text);
  assert.equal(data.filter, '{"since":');
  assert.equal(data.cost, '3.');
  assert.equal(data.withTax, 'f');
  assert.equal(parameterJson(operation.parameters, {}), '{}');
});
