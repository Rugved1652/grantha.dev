import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { parseSpec } from '@/lib/openapi/catalog';
import { makeStarter } from '@/scripts/template';
import { createProject } from '@/packages/create-grantha/src/create';

const run = promisify(execFile);
const create = (target: string, ...args: string[]) =>
  run(process.execPath, ['--import', 'tsx', 'scripts/create.ts', target, ...args]);

test('scaffolds a new site with a bundled spec and leaves existing directories intact', async (t) => {
  const tmp = await mkdtemp(join(tmpdir(), 'grantha-create-test-'));
  t.after(() => rm(tmp, { recursive: true, force: true }));
  const target = join(tmp, 'library');
  await assert.rejects(create(target, join(tmp, 'does-not-exist.yaml')));
  assert.deepEqual(await readdir(tmp), []);
  await create(target, 'tests/fixtures/books/openapi.yaml');
  const contents = await readdir(target);
  for (const name of ['.git', '.next', '.env', 'node_modules', 'test-results'])
    assert.ok(!contents.includes(name));
  for (const name of [
    'package-lock.json',
    'package.json',
    'grantha.config.ts',
    'content',
    'app',
    'README.md',
    'LICENSE',
    'CONTRIBUTING.md',
    'SECURITY.md',
    'playwright.static.config.ts',
  ])
    assert.ok(contents.includes(name));
  assert.match(await readFile(join(target, 'content/home/index.mdx'), 'utf8'), /<Hero/);
  assert.match(await readFile(join(target, 'LICENSE'), 'utf8'), /emerald tech labs/);
  const file = join(target, 'content/openapi.json');
  const raw = await readFile(file, 'utf8');
  assert.equal((await parseSpec(raw)).catalog.title, 'Library API');
  await assert.rejects(create(target), /EEXIST/);
  assert.equal(await readFile(file, 'utf8'), raw);
});

test('the CLI starter is repeatable and contains only the generated site', async () => {
  const files = await makeStarter();
  assert.deepEqual(await makeStarter(), files);
  const entries = Object.keys(files);
  assert.ok(files['containers/Sections/ExplorerPage.tsx']);
  assert.doesNotMatch(files['grantha.config.ts'], /explorerExamples/);
  assert.ok(!entries.some((file) => file.startsWith('examples/explorer/')));
  for (const entry of entries) {
    assert.doesNotMatch(entry, /\.zip(?:\.sha256)?$/i);
    assert.doesNotMatch(
      entry,
      /(?:^|\/)(?:\.env.*|\.npmrc|\.git|\.github|\.next|node_modules|website|packages|dist|public|starter|PUBLISHING\.md|app\/examples|content\/openapi\.[^/]+)(?:\/|$)/
    );
  }
  const pkg = JSON.parse(files['package.json']);
  const lock = JSON.parse(files['package-lock.json']);
  assert.equal(pkg.name, lock.packages[''].name);
  assert.deepEqual(pkg.devDependencies, lock.packages[''].devDependencies);
  assert.equal(pkg.private, true);
  assert.equal(pkg.homepage, undefined);
  assert.equal(pkg.repository, undefined);
  assert.equal(pkg.bugs, undefined);
  assert.equal(pkg.scripts.prebuild, undefined);
  assert.equal(pkg.scripts['pack:cli'], undefined);
  assert.ok(!entries.includes('content/docs/quickstart.mdx'));
  assert.ok(!entries.includes('content/docs/hi/introduction.mdx'));
  assert.match(files['content/docs/introduction.mdx'], /<ApiIntro \/>/);
  assert.doesNotMatch(files['content/docs/introduction.mdx'], /\/guides\/quickstart/);
  assert.match(files['examples/docs/hi/introduction.mdx'], /<ApiIntro \/>/);
  assert.match(files['content/home/index.mdx'], /<GuideLinks/);
  assert.match(files['app/(default)/page.tsx'], /Documentation/);
  assert.match(files['containers/Sections/Documentation.tsx'], /landingComponents/);
  for (const file of [
    'lib/openapi/resource-pages.ts',
    'lib/openapi/mcp.ts',
    'containers/Sections/PlaygroundPanel.tsx',
  ])
    assert.equal(files[file], await readFile(file, 'utf8'));
  assert.match(files['grantha.config.ts'], /mcpPlaygroundServers: \[\]/);
  assert.match(files['.gitignore'], /\.env/);
});

test('rejects unsafe starter paths and creates sites in empty directories', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'grantha-paths-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const path of ['../bad', 'app/../bad', '/bad', 'C:/bad', 'app\\bad', 'app//bad']) {
    await assert.rejects(createProject({ [path]: 'example' }, root), /Invalid starter entry/);
  }
  assert.deepEqual(await readdir(root), []);
  await createProject(await makeStarter(), root);
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.name, basename(root).toLowerCase());
  assert.ok((await readdir(root)).includes('app'));
});
