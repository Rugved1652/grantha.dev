import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jsonPreview } from '@/lib/json-preview';

test('formats without changing numeric precision or escapes', () => {
  const raw = String.raw`{"id":9223372036854775807,"label":"\u003d","n":1.200e-10,"zip":"0002"}`;
  const { pretty, root } = jsonPreview(raw);
  assert.equal(pretty?.replace(/\s/g, ''), raw);
  assert.equal(root?.type, 'object');
  assert.equal(root?.children?.length, 4);
  assert.equal(jsonPreview('null').pretty, 'null');
  assert.equal(jsonPreview('false').pretty, 'false');
});

test('points to the syntax error without embedding private content in error text', () => {
  const issue = jsonPreview('{\n "private value": 1,\n}').error;
  assert.match(issue ?? '', /Invalid JSON at line 3, column 1/);
  assert.doesNotMatch(issue ?? '', /private/);
  assert.ok(jsonPreview('/* Disallow comments */{}').error);
  assert.ok(jsonPreview('<html>Oops</html>').error);
  assert.ok(jsonPreview('{"key":}').error);
});

test('limits formatting work while leaving raw content available', () => {
  for (const json of [
    '['.repeat(75) + '1' + ']'.repeat(75),
    JSON.stringify('x'.repeat(150000)),
    JSON.stringify(Array(5100).fill(0)),
  ]) {
    assert.deepEqual(jsonPreview(json), {});
  }
});
