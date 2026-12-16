import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, rm, writeFile, rename } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createElement } from 'react';
import type { DocumentModule } from '@/Types/content.types';
import type { EditionMenu } from '@/Types/documentation.types';
import { createGuideIndex } from '@/lib/content/collection';
import { selectDocuments } from '@/lib/content/variants';
import { createEditions } from '@/lib/editions';
import { selectSpec, validVersion } from '@/lib/openapi/location.mjs';
import { docsNavbar } from '@/lib/navigation';
import { documentLink, menuPath } from '@/lib/routes';

const source = {
  demo: false,
  file: 'api.json',
  active: 'v2',
  items: [
    { id: 'v1', spec: 'old.yaml', deprecated: true },
    { id: 'v2', spec: 'api.json', latest: true },
  ],
};
const i18n = { defaultLocale: 'fr', fallbackLocale: 'en', locales: ['en', 'fr', 'ar', 'pt-BR'] };
const config = createEditions({ i18n }, source);
const doc = (title: string, icon?: string): DocumentModule => ({
  default: () => createElement('p', null, title),
  grantha: { title, icon, text: title, headings: [], description: '' },
});

test('generates every locale and version and leaves the default URLs intact', () => {
  assert.equal(config.params.length, 8);
  assert.equal(config.base.prefix, '');
  assert.equal(config.base.version.id, 'v2');
  assert.equal(config.base.locale.code, 'fr');
  assert.equal(config.fallback.code, 'en');
  assert.equal(config.find({ locale: 'ar', version: 'v1' })?.locale.dir, 'rtl');
  assert.equal(config.find({ locale: 'pt-BR', version: 'v2' })?.prefix, '/pt-BR/v2');
  assert.equal(config.find({ locale: 'en', version: 'v3' }), undefined);
  assert.equal(
    createEditions({}, { file: 'api.yaml', demo: false, active: '', items: [] }).editions.length,
    1
  );
});

test('catches ambiguous destinations and invalid version statuses up front', () => {
  for (const id of [
    '',
    '../draft',
    'v3/docs',
    '..',
    'foo?x',
    'ctor\\foo',
    '__proto__',
    'operations',
  ])
    assert.equal(validVersion(id), false, id);
  assert.ok(validVersion('2026-08.1-beta'));
  assert.throws(
    () => createEditions({ i18n: { ...i18n, locales: ['fr', 'FR', 'en'] } }, source),
    /Duplicate/
  );
  assert.throws(
    () => createEditions({ i18n: { ...i18n, fallbackLocale: 'nl' } }, source),
    /fallbackLocale/
  );
  assert.throws(
    () => createEditions({ i18n: { ...i18n, locales: ['en', 'fr', '../hi'] } }, source),
    /language tag/
  );
  assert.throws(() => createEditions({}, { ...source, active: 'old' }), /default/);
  assert.throws(
    () => createEditions({}, { ...source, items: source.items.map((x) => ({ ...x, id: 'v2' })) }),
    /Duplicate/
  );
  assert.throws(
    () =>
      createEditions(
        {},
        { ...source, items: source.items.map((x) => ({ ...x, deprecated: true })) }
      ),
    /deprecated/
  );
  assert.throws(
    () =>
      createEditions(
        {},
        { ...source, items: source.items.map((x) => ({ ...x, latest: true, deprecated: false })) }
      ),
    /Only one/
  );
  assert.throws(
    () => createEditions({}, { ...source, items: [{ id: 'en', spec: 'en.json' }] }),
    /different IDs/
  );
});

test('discovers version files naturally, respects explicit configuration and single-spec overrides', async () => {
  const original = process.cwd();
  const directory = await mkdtemp(join(tmpdir(), 'grantha-specs-'));
  const env = ['GRANTHA_SPEC', 'LIPI_SPEC', 'ATLAS_SPEC'].map(
    (name) => [name, process.env[name]] as const
  );
  try {
    process.chdir(directory);
    for (const [name] of env) delete process.env[name];
    assert.equal(selectSpec().demo, true);
    await mkdir('content/openapi', { recursive: true });
    await writeFile('content/openapi/v2.json', '{}');
    await writeFile('content/openapi/v10.yml', '{}');
    await writeFile('content/openapi/notes.md', 'ignored');
    assert.deepEqual(
      selectSpec().items.map((item) => item.id),
      ['v10', 'v2']
    );
    assert.equal(selectSpec().active, 'v10');
    await writeFile('content/openapi/v2.yaml', '{}');
    assert.throws(() => selectSpec(), /one YAML or JSON/);
    assert.equal(
      selectSpec({ default: 'v2', items: [{ id: 'v2', spec: 'content/openapi/v2.json' }] }).file,
      'content/openapi/v2.json'
    );
    await rename('content/openapi/v2.yaml', 'content/openapi.yaml');
    assert.throws(() => selectSpec(), /single spec/);
    const versions = {
      default: 'v2',
      items: [
        { id: 'v2', label: 'Stable' },
        { id: 'next', spec: 'preview.yaml' },
      ],
    };
    const explicit = selectSpec(versions);
    assert.equal(explicit.file, 'content/openapi/v2.json');
    assert.equal(explicit.items[1].spec, 'preview.yaml');
    assert.throws(() => selectSpec({ ...versions, default: 'v9' }), /match/);
    assert.throws(
      () =>
        selectSpec({ default: 'v1', items: [{ id: 'v1', spec: 'https://example.com/test.json' }] }),
      /local/
    );
    process.env.GRANTHA_SPEC = 'content/openapi.yaml';
    assert.equal(selectSpec(versions).items.length, 0);
    assert.equal(selectSpec().file, 'content/openapi.yaml');
    delete process.env.GRANTHA_SPEC;
    await rm('content/openapi', { recursive: true });
    for (const folder of ['v1', 'v2', 'v10', 'v2-beta', 'videos', 'operations', 'v3.1', 'hi']) {
      await mkdir('content/docs/' + folder, { recursive: true });
      await writeFile('content/docs/' + folder + '/hello.mdx', '---\ntitle: Greeting\n---');
    }
    const folders = selectSpec();
    assert.equal(folders.active, 'v10');
    assert.deepEqual(
      folders.items.map(({ id }) => id),
      ['v10', 'v3.1', 'v2-beta', 'v2', 'v1']
    );
    assert.ok(folders.items.every(({ spec }) => spec === 'content/openapi.yaml'));
    const manual = selectSpec({ default: 'stable', items: [{ id: 'stable' }, { id: 'next' }] });
    assert.deepEqual(
      manual.items.map(({ id }) => id),
      ['stable', 'next']
    );
    assert.ok(manual.items.every(({ spec }) => spec === 'content/openapi.yaml'));
  } finally {
    process.chdir(original);
    for (const [name, value] of env) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    await rm(directory, { recursive: true, force: true });
  }
});

test('selects a stable guide slug and icon, localizes notes and never leaks a different release', () => {
  const edition = config.find({ locale: 'fr', version: 'v2' })!;
  const files: [string, DocumentModule][] = [
    ['v2/fr/start/index.mdx', doc('Démarrer')],
    ['start.mdx', doc('Install', 'Rocket')],
    ['v1/start.mdx', doc('Old setup')],
    ['ar/start.mdx', doc('Other locale')],
    ['v2/en/start.mdx', doc('New setup')],
    ['fr/start.mdx', doc('Démarrage')],
    ['v2/fr/operations/index.mdx', doc('Note Index')],
    ['fr/v2/operations/list-users.mdx', doc('Note utilisateurs')],
    ['en/help.mdx', doc('Help')],
    ['v1/changelog.mdx', doc('Old release')],
    ['v2/usage.mdx', doc('New endpoint')],
    ['fr/usage.mdx', doc('Generic instructions')],
  ];
  for (const order of [files, [...files].reverse()]) {
    const selected = selectDocuments(order, edition, config);
    const index = createGuideIndex(selected, '/fr/v2/guides', ['start'], 'fr');
    assert.equal(index.guides.length, 3);
    assert.equal(index.guides[0].url, '/fr/v2/guides/start');
    assert.equal(index.guides[0].title, 'Démarrer');
    assert.equal(index.guides[0].icon, 'Rocket');
    assert.equal(index.guideFor(['help'])?.grantha.language, 'en');
    assert.equal(index.guideFor(['usage'])?.grantha.title, 'New endpoint');
    assert.equal(index.notesFor('index')?.grantha.title, 'Note Index');
    assert.equal(index.notesFor('list-users')?.grantha.language, 'fr');
    assert.equal(index.guideFor(['changelog']), undefined);
  }
  assert.throws(
    () => selectDocuments([...files, ['start/index.mdx', doc('Duplicate')]], edition, config),
    /Duplicate MDX/
  );
  assert.throws(
    () => selectDocuments([...files, ['fr/v2/start.mdx', doc('Duplicate')]], edition, config),
    /Duplicate MDX/
  );
});

test('localizes generated homepages and rewrites only internal docs URLs', () => {
  const chosen = selectDocuments(
    [
      ['index.mdx', doc('Base')],
      ['fr.mdx', doc('Accueil')],
      ['v2/fr.mdx', doc('Nouveau')],
    ],
    config.base,
    config,
    true
  );
  assert.equal(chosen[0][0], 'index.mdx');
  assert.equal(chosen[0][1].grantha.title, 'Nouveau');
  for (const destination of [
    '/guides',
    '/reference/x?q=2#form',
    '/openapi.json',
    '/search.json',
    '/guides/how#what',
  ])
    assert.equal(documentLink('/fr/v2', destination), '/fr/v2' + destination);
  for (const other of [
    '#title',
    '//other.test/guides',
    'https://example.org/',
    '/guides-admin',
    '/pricing',
    '/en/v1/guides',
  ])
    assert.equal(documentLink('/fr/v2', other), other);
});

test('a switch keeps a matching route, handles missing operations and preserves encoded filenames', () => {
  const menu: EditionMenu = {
    version: 'v2',
    locale: 'fr',
    prefix: '/fr/v2',
    versions: [],
    locales: [],
    destinations: {
      '/fr/v1': {
        '/reference/usage': '/reference',
        '/guides/news': '/guides',
        '/reference/foo-2': '/reference/foo',
      },
    },
  };
  assert.equal(menuPath(menu, '/fr/v2/reference/usage/', 'fr', 'v1'), '/fr/v1/reference');
  assert.equal(menuPath(menu, '/fr/v2/reference/foo-2', 'fr', 'v1'), '/fr/v1/reference/foo');
  assert.equal(menuPath(menu, '/fr/v2/guides/news', 'fr', 'v1'), '/fr/v1/guides');
  assert.equal(menuPath(menu, '/fr/v2/guides/caf%C3%A9', 'en', 'v2'), '/en/v2/guides/caf%C3%A9');
  assert.equal(menuPath(menu, '/fr/v2/', 'ar', 'v2'), '/ar/v2');
});

test('keeps navbar links in the selected edition and hides unavailable resources', () => {
  const tabs = [
    { label: 'Start', href: '/guides' },
    { label: 'Tutorial', href: '/guides/setup' },
    { label: 'Legacy', href: '/guides/removed' },
    { label: 'HTTP', href: '/reference' },
    { label: 'Libraries', href: '/sdks/' },
    { label: 'MCP', href: '/mcp' },
    { label: 'Help', href: 'https://support.example.test' },
    { label: '', href: '/not-visible' },
    { label: 'Invalid', href: 'javascript:void(0)' },
  ];
  const prefix = '/hi/v2';
  const guides = [{ url: prefix + '/guides/welcome' }, { url: prefix + '/guides/setup' }];
  const resources = [{ url: prefix + '/sdks' }];
  const links = docsNavbar(tabs, prefix, prefix + '/guides/setup', guides, resources);
  assert.deepEqual(
    links.map((item) => item.href),
    [
      prefix + '/guides/welcome',
      prefix + '/guides/setup',
      prefix + '/reference',
      prefix + '/sdks',
      'https://support.example.test',
    ]
  );
  assert.deepEqual(
    links.filter((item) => item.active).map((item) => item.label),
    ['Tutorial']
  );
  const missing = docsNavbar(tabs, prefix, prefix + '/websockets', [], resources);
  assert.deepEqual(
    missing.map((item) => item.label),
    ['HTTP', 'Libraries', 'Help']
  );
  assert.equal(missing[0].active, true);
});

test('keeps the standalone explorer separate from the example reference tab', () => {
  const tabs = [
    { label: 'Example API', href: '/reference' },
    { label: 'Explorer', href: '/specification' },
  ];
  const resources = [{ url: '/hi/v1/specification' }, { url: '/hi/v1/mcp' }];
  const current = (path: string, links = tabs) =>
    docsNavbar(links, '/hi/v1', '/hi/v1' + path, [], resources)
      .filter((item) => item.active)
      .map((item) => item.label);
  assert.deepEqual(current('/specification'), ['Explorer']);
  assert.deepEqual(current('/specification/extra'), ['Explorer']);
  assert.deepEqual(current('/specification', tabs.slice(0, 1)), []);
  assert.deepEqual(current('/mcp'), ['Example API']);
  assert.deepEqual(current('/reference/mcp/tools/get-user'), ['Example API']);
  assert.deepEqual(
    current('/reference/mcp/tools/get-user', [...tabs, { label: 'Tools', href: '/mcp' }]),
    ['Tools']
  );
});

test('uses edition-specific introductions and leaves inactive releases out of ordinary guides', () => {
  const edition = config.find({ locale: 'fr', version: 'v2' })!;
  const index = selectDocuments(
    [
      ['index.mdx', doc('Shared')],
      ['v1/index.mdx', doc('Old')],
      ['v2/index.mdx', doc('New')],
      ['v2/fr/index.mdx', doc('Local')],
    ],
    edition,
    config,
    true
  );
  assert.equal(index.length, 1);
  assert.equal(index[0][1].grantha.title, 'Local');
  const guides = selectDocuments(
    [
      ['v99/private.mdx', doc('Not active')],
      ['videos/index.mdx', doc('Videos')],
    ],
    edition,
    config
  );
  assert.deepEqual(
    guides.map(([name]) => name),
    ['videos/index.mdx']
  );
});
