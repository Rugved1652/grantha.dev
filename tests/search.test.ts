import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchDocs, type SearchEntry } from '@/lib/search';

const entries: SearchEntry[] = [
  { title: 'Introduction', url: '/intro', description: 'First steps' },
  { title: 'Requests', url: '/requests', description: 'Examples' },
  { title: 'Rate limits', url: '/limits', description: 'When to retry' },
  {
    title: 'List users',
    url: '/users',
    method: 'GET',
    group: 'Users',
    path: '/v1/users',
    id: 'fetchMembers',
    deprecated: false,
  },
];
const index = new Map([
  ['/intro', 'Generate an API reference. Set limit to 2.'],
  ['/requests', 'When can I retry a rate-limited request?'],
  ['/users', 'Query parameters limit created_at status'],
]);

const urls = (query: string) => searchDocs(entries, index, query).map(({ entry }) => entry.url);

test('ranks a matching title first and returns relevant excerpts for guide text', () => {
  assert.deepEqual(urls('  RATE   limit '), ['/limits', '/requests']);
  assert.deepEqual(urls('rate limits'), ['/limits']);
  assert.equal(
    searchDocs(entries, index, 'retry')[0].summary,
    'When can I retry a rate-limited request?'
  );
  assert.deepEqual(
    urls(''),
    entries.map((item) => item.url)
  );
  assert.deepEqual(urls('does not exist'), []);
});

test('matches methods, paths, operationIds and indexed fields without requiring the network', () => {
  for (const term of ['GET users', '/v1/users', 'Members', 'fetchMembers', 'GET created_at']) {
    assert.deepEqual(urls(term), ['/users']);
  }
  assert.equal(searchDocs(entries, new Map(), 'First steps')[0].entry.url, '/intro');
  assert.equal(searchDocs(Array(60).fill(entries[0]), index, 'intro').length, 50);
});
