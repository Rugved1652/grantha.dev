import assert from 'node:assert/strict';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { openInbox } from '../website/inbox/database';
import { receiveRequest } from '../website/inbox/handler';
import { saveRequest, windowSeconds } from '../website/inbox/requests';
import { interestSchema, type Interest } from '../utils/validations/interestSchema';

const joinCloud = {
  kind: 'waitlist',
  topic: 'cloud',
  email: 'Reader@Example.com',
  message: '',
} as const;
const signup = interestSchema.parse(joinCloud);
const local = async (t: TestContext) => {
  const directory = await mkdtemp(join(tmpdir(), 'grantha-inbox-'));
  const env = { NODE_ENV: 'test', GRANTHA_INBOX_DIR: directory } as const;
  const db = await openInbox(env);
  t.after(async () => {
    await db.close();
    await rm(directory, { force: true, recursive: true });
  });
  return { directory, db, env };
};

const origin = 'https://grantha.dev';
const post = (value: unknown, overrides: Record<string, string> = {}) =>
  new Request(origin + '/api/requests', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin, ...overrides },
    body: typeof value === 'string' ? value : JSON.stringify(value),
  });

test('accepts only valid plan, migration and feedback combinations', () => {
  assert.equal(signup.email, 'reader@example.com');
  const service = {
    ...joinCloud,
    kind: 'service',
    topic: 'swagger',
    message: '  Move our docs.  ',
  };
  assert.equal(interestSchema.parse(service).message, 'Move our docs.');
  const anonymous = { kind: 'feedback', topic: 'idea', email: '', message: 'Add tables' };
  assert.ok(interestSchema.safeParse(anonymous).success);
  for (const invalid of [
    { ...joinCloud, topic: 'free' },
    { ...joinCloud, email: ' ' },
    { ...joinCloud, message: 'extra' },
    { ...joinCloud, email: 'test@' },
    { ...joinCloud, website: 'automated' },
    { ...joinCloud, unknown: 1 },
    { ...anonymous, topic: 'privacy' },
    { ...anonymous, email: 'wrong' },
    { ...service, email: '' },
    { ...service, message: '   ' },
    { ...service, message: '🟧'.repeat(2001) },
    { ...service, message: 'Invalid\u0000data' },
  ])
    assert.equal(interestSchema.safeParse(invalid).success, false);
});

test('rejects cross-origin, malformed and oversized bodies before opening storage', async () => {
  const cases: [Request, number][] = [
    [post(joinCloud, { origin: 'https://example.org' }), 403],
    [post(joinCloud, { origin: '' }), 403],
    [post(joinCloud, { 'sec-fetch-site': 'cross-site' }), 403],
    [post(joinCloud, { 'content-type': 'text/plain' }), 415],
    [post('{'), 400],
    [post({}), 400],
    [post('x'.repeat(13000)), 413],
    [post(joinCloud, { 'content-length': '20000' }), 413],
  ];
  let opened = false;
  for (const [request, status] of cases) {
    const result = await receiveRequest(request, async () => {
      opened = true;
      throw Error();
    });
    assert.equal(result.status, status);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await result.json(), { ok: false });
  }
  assert.equal(opened, false);
});

test('waitlist is durable, private and idempotent per plan, even on simultaneous joins', async (t) => {
  const { db, env, directory } = await local(t);
  const results = await Promise.all(
    [joinCloud, signup, { ...signup, topic: 'pro' }].map((entry) =>
      receiveRequest(post(entry), async () => db)
    )
  );
  for (const response of results) {
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  }
  const reopened = await openInbox(env);
  try {
    const rows = await reopened.sql`SELECT email, topic FROM grantha_inbox ORDER BY topic`;
    assert.deepEqual(
      rows.map((item) => [item.email, item.topic]),
      [
        [signup.email, 'cloud'],
        [signup.email, 'pro'],
      ]
    );
    if (process.platform !== 'win32')
      assert.equal((await stat(join(directory, 'inbox.sqlite'))).mode & 0o077, 0);
  } finally {
    await reopened.close();
  }
});

test('limits repeated signups across connections and releases them the next window', async (t) => {
  const { db, env } = await local(t);
  const time = new Date('2026-01-01T10:01:00Z');
  const second = await openInbox(env);
  try {
    for (let n = 0; n < 8; n++) assert.ok(await saveRequest(db, signup, time));
    assert.equal(await saveRequest(second, signup, time), false);
    const later = new Date(time.getTime() + windowSeconds * 1000);
    assert.ok(await saveRequest(second, signup, later));
    const counters = await db.sql`SELECT bucket, hits FROM grantha_rate_limits`;
    assert.equal(counters.length, 2);
    assert.ok(counters.every(({ bucket, hits }) => hits === 1 && !String(bucket).includes('@')));
  } finally {
    await second.close();
  }
});

test('stores text as data, permits anonymous feedback and preserves service selections', async (t) => {
  const { db } = await local(t);
  const message = "We’d like “API v1” here.\nUse <Docs> and 'quotes'.";
  const entries: Interest[] = [
    { kind: 'feedback', email: '', topic: 'problem', message },
    { kind: 'service', email: 'maintainer@example.com', topic: 'migration', message },
  ];
  for (const value of entries) assert.ok(await saveRequest(db, value));
  const entriesRead =
    await db.sql`SELECT kind, email, topic, message FROM grantha_inbox ORDER BY kind`;
  assert.deepEqual(
    entriesRead.map((row) => ({ ...row })),
    entries
  );
});

test('production rejects missing persistent storage and hides driver errors', async (t) => {
  await assert.rejects(openInbox({ NODE_ENV: 'production' }), /persistent inbox/);
  await assert.rejects(
    openInbox({ NODE_ENV: 'production', VERCEL: '1', GRANTHA_INBOX_DIR: 'tmp' })
  );
  const logger = t.mock.method(console, 'error', () => {});
  const response = await receiveRequest(post(signup), async () => {
    throw Error('Details about ' + signup.email);
  });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { ok: false });
  assert.ok(!JSON.stringify(logger.mock.calls[0].arguments).includes(signup.email));
});
