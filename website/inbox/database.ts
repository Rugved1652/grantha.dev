import { mkdir, open } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import postgres from 'postgres';

type Value = string | number;
type Sql = (
  strings: TemplateStringsArray,
  ...values: Value[]
) => Promise<Record<string, unknown>[]>;

export interface Inbox {
  sql: Sql;
  close: () => Promise<void>;
}

export const initialize = async ({ sql }: Inbox) => {
  await sql`CREATE TABLE IF NOT EXISTS grantha_inbox (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    kind TEXT NOT NULL,
    topic TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL
  )`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS grantha_waitlist
    ON grantha_inbox (email, topic) WHERE kind = 'waitlist'`;
  await sql`CREATE TABLE IF NOT EXISTS grantha_rate_limits (
    bucket TEXT PRIMARY KEY,
    expires_at BIGINT NOT NULL,
    hits INTEGER NOT NULL
  )`;
};

const openPostgres = (connection: string): Inbox => {
  const url = new URL(connection);
  if (!['postgres:', 'postgresql:'].includes(url.protocol))
    throw Error('Expected a PostgreSQL URL.');
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const pool = postgres(connection, {
    ssl: local ? false : 'verify-full',
    prepare: false,
    connect_timeout: 5,
    idle_timeout: 10,
    query_timeout: 8,
    max: 2,
    onnotice: false,
  });
  return {
    sql: async (strings, ...values) => pool(strings, ...values),
    close: () => pool.end({ timeout: 2 }),
  };
};

const openLocal = async (directory: string): Promise<Inbox> => {
  const { DatabaseSync } = await import('node:sqlite');
  const root = resolve(directory);
  await mkdir(root, { recursive: true, mode: 0o700 });
  const path = join(root, 'inbox.sqlite');
  const file = await open(path, 'a', 0o600);
  await file.close();
  const db = new DatabaseSync(path);
  db.exec('PRAGMA busy_timeout = 3000');
  // Both drivers receive only the static SQL fragments. Every field is bound separately.
  const inbox: Inbox = {
    sql: async (strings, ...values) => db.prepare(strings.join('?')).all(...values),
    close: async () => db.close(),
  };
  try {
    await initialize(inbox);
    return inbox;
  } catch (error) {
    db.close();
    throw error;
  }
};

export const openInbox = async (env: NodeJS.ProcessEnv = process.env): Promise<Inbox> => {
  if (env.NODE_ENV !== 'development' && env.GRANTHA_DATABASE_URL)
    return openPostgres(env.GRANTHA_DATABASE_URL);
  // A temporary filesystem in a serverless function cannot retain submissions.
  if (env.NODE_ENV === 'production')
    throw Error('Configure a persistent inbox with GRANTHA_DATABASE_URL.');
  return openLocal(env.GRANTHA_INBOX_DIR || '.grantha');
};
