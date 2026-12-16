import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import * as runtime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { evaluate } from '@mdx-js/mdx';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import type { DocumentModule } from '@/Types/content.types';
import { createGuideIndex } from '@/lib/content/collection';
import remarkGrantha from '@/lib/content/remark.mjs';
import rehypeGrantha from '@/lib/content/highlight.mjs';

// Only evaluate static test fixtures here. Next compiles site content at build time.
const compile = (value: string) =>
  evaluate(value, {
    ...runtime,
    remarkPlugins: [remarkFrontmatter, remarkGfm, remarkGrantha],
    rehypePlugins: [rehypeGrantha],
  });

test('one MDX pass keeps links, headings, GFM and reader-facing search text in sync', async () => {
  const doc = await compile(`---
title: "Hello 'world'"
description: An example
internal: excluded
---

## Read **this** now

<Note label="privateProp">Inside the note.</Note>

### Read this now

| Heading |
| --- |
| \`visible\` |

{1 + 2}
`);
  const headings = [
    { id: 'read-this-now', content: 'Read this now', depth: 2 },
    { id: 'read-this-now-1', content: 'Read this now', depth: 3 },
  ];
  assert.deepEqual(doc.grantha, {
    title: "Hello 'world'",
    description: 'An example',
    headings,
    text: "Hello 'world' An example Read this now Inside the note. Read this now Heading visible",
  });
  const html = renderToStaticMarkup(createElement(doc.default, { components: { Note: 'aside' } }));
  for (const { id } of headings) assert.ok(html.includes('id="' + id + '"'));
  assert.match(html, /<table>/);
  assert.doesNotMatch(html, /excluded/);
});

test('search includes Vayu labels and panel text while navigation only links to visible headings', async () => {
  const doc = await compile(`---
title: Examples
---

## Client {"dynamicLabel"}

<Tabs label="privateAttribute">
  <Tab title="Ruby">
    ### Install

    Use the gem.
  </Tab>
</Tabs>

<Details title="Rate limits">
  ### Optional

  Retry later.
</Details>

## Install
`);
  assert.deepEqual(doc.grantha, {
    title: 'Examples',
    description: '',
    headings: [
      { id: 'client', depth: 2, content: 'Client' },
      { id: 'install', depth: 2, content: 'Install' },
    ],
    text: 'Examples Client Ruby Install Use the gem. Rate limits Optional Retry later. Install',
  });
});

test('code titles, source indentation and themes survive compilation, including unknown grammars', async () => {
  const doc = await compile(
    [
      '---',
      'title: Samples',
      '---',
      '',
      '```json title="API response"',
      '{',
      '  "answer": 42',
      '}',
      '```',
      '',
      "```my-format title='Protocol'",
      '<message>',
      '```',
    ].join('\n')
  );
  const html = renderToStaticMarkup(createElement(doc.default, {}));
  assert.match(html, /title="API response"/);
  assert.match(html, /--shiki-light/);
  assert.match(html, /--shiki-dark/);
  assert.match(html.replace(/<[^>]+>/g, ''), /\{\n  &quot;answer&quot;: 42\n\}/);
  assert.match(html, /title="Protocol"/);
  assert.match(html, /&lt;message&gt;/);
});

test('MDX accepts a sidebar icon and rejects invalid icon names in frontmatter', async () => {
  const fixture = await compile('---\ntitle: Setup\nicon: Rocket\n---\n');
  assert.equal((fixture.grantha as DocumentModule['grantha']).icon, 'Rocket');
  await assert.rejects(compile('---\ntitle: Setup\nicon: [Rocket]\n---'), /icon/);
});

test('MDX reports invalid titles and descriptions before publishing', async () => {
  await assert.rejects(compile('No metadata'), /title/);
  await assert.rejects(compile('---\ntitle: "  "\n---'), /title/);
  await assert.rejects(compile('---\ntitle: Guide\ndescription: [bad]\n---'), /description/);
});

const document = (title: string): DocumentModule => ({
  default: () => createElement('p', null, title),
  grantha: { title, description: '', headings: [], text: title },
});

test('indexes nested guides in configured order without exposing endpoint notes as pages', () => {
  const { guides, guideFor, notesFor } = createGuideIndex(
    [
      ['tools/how to.mdx', document('Alpha')],
      ['index.mdx', document('Welcome')],
      ['quickstart/index.mdx', document('Start')],
      ['operations/list-users.mdx', document('Notes')],
      ['operations/index.mdx', document('Index endpoint')],
      ['advanced.mdx', document('Beta')],
    ],
    '/guides',
    ['quickstart']
  );
  assert.deepEqual(
    guides.map(({ url }) => url),
    ['/guides', '/guides/quickstart', '/guides/tools/how%20to', '/guides/advanced']
  );
  assert.equal(guideFor(['quickstart'])?.grantha.title, 'Start');
  assert.equal(notesFor('list-users')?.grantha.title, 'Notes');
  assert.equal(notesFor('index')?.grantha.title, 'Index endpoint');
  assert.equal(guideFor(['operations', 'list-users']), undefined);
  assert.equal(guideFor(['missing']), undefined);
  assert.deepEqual(createGuideIndex([], '/guides', []).guides, []);
});

test('duplicate index paths fail with both source filenames', () => {
  assert.throws(
    () =>
      createGuideIndex(
        [
          ['links.mdx', document('First')],
          ['links/index.mdx', document('Second')],
        ],
        '/guides',
        []
      ),
    /links\.mdx and links\/index\.mdx/
  );
});

test('groups topics under the local guide and preserves direct routes and author indexes', () => {
  const files: [string, DocumentModule][] = [
    ['overview.mdx', document('Introduction')],
    ['usage.mdx', document('Usage guide')],
    ['deep/first call.mdx', document('First call')],
    ['other.mdx', document('New guide')],
  ];
  const base = '/hi/v2/guides';
  const sections = { overview: [], usage: ['deep/first call'] };
  const index = (documents: typeof files) =>
    createGuideIndex(documents, base, Object.keys(sections), 'hi', sections);
  const { guides, guideFor } = index(files);
  assert.deepEqual(
    guides.filter((g) => !g.parentUrl).map((g) => g.title),
    ['Introduction', 'Usage guide', 'New guide']
  );
  assert.equal(guideFor([]), guideFor(['overview']));
  assert.equal(guides[0].indexUrl, base);
  const detail = guideFor(['deep', 'first%20call']);
  assert.ok(detail);
  assert.equal(guides[detail.index].parentUrl, base + '/usage');
  const missing = index(files.filter(([name]) => name !== 'usage.mdx'));
  assert.ok(missing.guides.every((g) => !g.parentUrl));
  assert.equal(
    index([...files, ['index.mdx', document('Home')]]).guideFor([])?.grantha.title,
    'Home'
  );
});

test('encoded and decoded guide paths select the same page and pager position', () => {
  const { guideFor, guides } = createGuideIndex(
    [
      ['workflows/管理/index.mdx', document('Administration')],
      ['workflows/à propos.mdx', document('About')],
    ],
    '/guides',
    ['workflows/管理']
  );
  for (const [index, { url, slugs }] of guides.entries()) {
    const encoded = url.split('/').slice(2);
    assert.equal(guideFor(slugs)?.index, index);
    assert.equal(guideFor(encoded), guideFor(slugs));
  }
  assert.equal(guideFor(['workflows%2F管理']), undefined);
  assert.throws(
    () =>
      createGuideIndex(
        [
          ['quick start.mdx', document('Quick start')],
          ['quick%20start.mdx', document('Ambiguous')],
        ],
        '/guides',
        []
      ),
    /Duplicate MDX route/
  );
});
