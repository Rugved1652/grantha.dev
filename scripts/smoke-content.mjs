import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const tutorial = `---
title: Borrowing a book
description: Look up a title.
---

## Read **this**

<Tabs label="Library clients">
  <Tab title="REST">
    <Endpoint id="findBook" />
  </Tab>
  <Tab title="JavaScript">
    Check the catalog.
  </Tab>
</Tabs>

## Read this

<Note title="Shelf number">Ask a librarian.</Note>
`;

// Runs only against the disposable, installed Library API project in smoke-cli.
// Start one dev server so stale indexes, routes and search results are observable.
export const verifyAuthoring = async (cwd) => {
  const server = join(cwd, 'scripts/serve.mjs');
  const child = spawn(
    process.execPath,
    [server, '--dev', '--hostname', '127.0.0.1', '--port', '0'],
    {
      cwd,
      env: {
        ...process.env,
        NEXT_TELEMETRY_DISABLED: '1',
        NO_COLOR: '1',
        // Conserve Linux inotify instances when another preview is already open.
        // Only this disposable server uses Watchpack polling. Turbopack still
        // watches the MDX collection through the normal loader dependency.
        WATCHPACK_POLLING: process.env.WATCHPACK_POLLING ?? '500',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );
  const done = once(child, 'close');
  let log = '';
  const record = (data) => {
    log = (log + data).slice(-12000);
  };
  child.stdout.on('data', record);
  child.stderr.on('data', record);
  const until = async (label, condition) => {
    const limit = Date.now() + 45000;
    while (Date.now() < limit && child.exitCode === null && !child.signalCode) {
      const result = await condition();
      if (result) return result;
      await delay(300);
    }
    throw Error('Dev server check failed for ' + label + '\n' + log);
  };

  try {
    const origin = await until('startup', () => log.match(/http:\/\/127\.0\.0\.1:[1-9]\d*/)?.[0]);
    const check = (path, matches, expected = 200) =>
      until(path, async () => {
        const response = await fetch(origin + path, { signal: AbortSignal.timeout(45000) }).catch(
          () => null
        );
        if (!response) return false;
        const text = await response.text();
        return response.status === expected && matches(text);
      });
    const docs = join(cwd, 'content/docs');
    const initial = join(docs, 'library/setup/index.mdx');
    const moved = join(docs, 'library/à propos.mdx');
    const oldUrl = '/guides/library/setup';
    const newUrl = '/guides/library/' + encodeURIComponent('à propos');
    await check('/guides/introduction', (html) => html.includes('Find a book by ISBN.'));
    await mkdir(join(docs, 'library/setup'), { recursive: true });
    await writeFile(initial, tutorial);
    await check(
      oldUrl,
      (html) =>
        html.includes('id="read-this-1"') &&
        html.includes('href="/reference/find-book"') &&
        html.includes('role="tablist"')
    );
    await check('/search.json', (json) => JSON.parse(json)[oldUrl]?.includes('Ask a librarian.'));
    await writeFile(initial, tutorial.replace('Ask a librarian.', 'Choose a bookshelf.'));
    await check(oldUrl, (html) => html.includes('Choose a bookshelf.'));
    await rename(initial, moved);
    await check(newUrl, (html) => html.includes('Choose a bookshelf.'));
    await check(oldUrl, () => true, 404);

    await mkdir(join(docs, 'operations'), { recursive: true });
    await writeFile(
      join(docs, 'operations/find-book.mdx'),
      '---\ntitle: Book notes\n---\n\n<Details title="ISBN">Enter thirteen digits.</Details>\n'
    );
    await check('/reference/find-book', (html) => html.includes('Enter thirteen digits.'));
    await check('/search.json', (json) => {
      const index = JSON.parse(json);
      return (
        index[newUrl]?.includes('Choose a bookshelf.') &&
        !index[oldUrl] &&
        index['/reference/find-book']?.includes('Enter thirteen digits.') &&
        !index['/guides/operations/find-book']
      );
    });
    await rm(moved);
    await check(newUrl, () => true, 404);
    await writeFile(
      join(docs, 'index.mdx'),
      '---\ntitle: Library overview\n---\n\nSpecial collections.\n'
    );
    await check('/guides', (html) => html.includes('Special collections.'));
    await rename(docs, join(cwd, 'saved-guides'));
    await check(
      '/guides',
      (html) => !html.includes('Special collections.') && html.includes('API Reference')
    );
    await check('/search.json', (json) =>
      Object.keys(JSON.parse(json)).every(
        (url) => url === '/reference' || url.startsWith('/reference/') || url === '/specification'
      )
    );
    const intro = join(cwd, 'content/reference/index.mdx');
    await writeFile(intro, '---\ntitle: Library playground\n---\n\nFind a rare book.\n');
    await check(
      '/reference',
      (html) => html.includes('Library playground') && html.includes('Find a rare book.')
    );
    await check('/search.json', (json) =>
      JSON.parse(json)['/reference'].includes('Find a rare book.')
    );
    for (const missing of ['/mcp', '/sdks', '/websockets', '/sandbox/v1/users'])
      await check(missing, () => true, 404);
    console.log(
      'Live MDX creation, edits, moves, removal, search, endpoint notes and overview passed.'
    );
  } finally {
    child.kill('SIGTERM');
    const timeout = setTimeout(() => child.kill('SIGKILL'), 10000);
    try {
      await done;
    } finally {
      clearTimeout(timeout);
    }
  }
};
