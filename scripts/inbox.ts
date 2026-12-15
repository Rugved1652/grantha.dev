import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { initialize, openInbox, type Inbox } from '../website/inbox/database';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { postgres: { type: 'boolean' } },
});
const [action = 'summary', arg] = positionals;
const usage =
  'npm run inbox -- [--postgres] init | summary | list | read <id> | related <id> | export [waitlist|service|feedback] | remove <id>';

const manage = async (db: Inbox) => {
  const { sql } = db;
  if (action === 'init') {
    await initialize(db);
    console.log('Inbox schema ready.');
  } else if (action === 'summary') {
    console.table(
      await sql`SELECT kind, topic, COUNT(*) AS entries FROM grantha_inbox
      GROUP BY kind, topic ORDER BY kind, topic`
    );
  } else if (action === 'list') {
    console.table(
      await sql`SELECT id, created_at, kind, topic FROM grantha_inbox
      ORDER BY created_at DESC LIMIT 100`
    );
  } else if (action === 'read' && z.uuid().safeParse(arg).success && arg) {
    const [item] = await sql`SELECT * FROM grantha_inbox WHERE id = ${arg}`;
    if (!item) throw Error();
    console.log(JSON.stringify(item, null, 2));
  } else if (action === 'related' && z.uuid().safeParse(arg).success && arg) {
    // A privacy request ID is enough to find matching rows without putting
    // someone's address in shell history or exporting everyone else's details.
    console.table(
      await sql`SELECT id, created_at, kind, topic FROM grantha_inbox
      WHERE email <> '' AND email = (SELECT email FROM grantha_inbox WHERE id = ${arg})
      ORDER BY created_at DESC`
    );
  } else if (action === 'remove' && z.uuid().safeParse(arg).success && arg) {
    const deleted = await sql`DELETE FROM grantha_inbox WHERE id = ${arg} RETURNING id`;
    if (!deleted.length) throw Error();
    console.log('Removed request', arg);
  } else if (action === 'export' && (!arg || ['waitlist', 'service', 'feedback'].includes(arg))) {
    const rows = arg
      ? await sql`SELECT * FROM grantha_inbox WHERE kind = ${arg} ORDER BY created_at`
      : await sql`SELECT * FROM grantha_inbox ORDER BY created_at`;
    const directory = join('.grantha', 'exports');
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const file = join(directory, 'grantha-inbox-' + (arg || 'all') + '-' + Date.now() + '.json');
    await writeFile(file, JSON.stringify(rows, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    console.log('Private export saved to', file, '(' + rows.length + ' entries).');
  } else {
    console.error(usage);
    process.exitCode = 1;
  }
};

const run = async () => {
  if (positionals.length > 2) {
    console.error(usage);
    process.exitCode = 1;
    return;
  }
  if (existsSync('.env.local')) process.loadEnvFile('.env.local');
  if (values.postgres && !process.env.GRANTHA_DATABASE_URL) {
    console.error('Set GRANTHA_DATABASE_URL to use PostgreSQL.');
    process.exitCode = 1;
    return;
  }
  const db = await openInbox({
    NODE_ENV: values.postgres ? 'production' : 'development',
    GRANTHA_INBOX_DIR: process.env.GRANTHA_INBOX_DIR,
    GRANTHA_DATABASE_URL: process.env.GRANTHA_DATABASE_URL,
  });
  try {
    console.log(values.postgres ? 'Using PostgreSQL.' : 'Using local SQLite.');
    await manage(db);
  } finally {
    await db.close();
  }
};

run().catch(() => {
  console.error(
    'Could not complete the inbox command. Check the connection, schema and request ID.'
  );
  process.exitCode = 1;
});
