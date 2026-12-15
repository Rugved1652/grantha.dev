import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { installCommand, site } from '../grantha.config.ts';
import { makeStarter } from './template.ts';
import { verifyAuthoring } from './smoke-content.mjs';
import { verifyEditions } from './smoke-editions.mjs';

const { name, version, homepage, repository, bugs } = JSON.parse(
  await readFile('packages/create-grantha/package.json', 'utf8')
);
const pack = resolve('dist', name + '-' + version + '.tgz');
const npm = process.env.npm_execpath;
const sandbox = await mkdtemp(join(tmpdir(), 'grantha-release-'));
const run = (cwd, args, success = true) => {
  const result = spawnSync(process.execPath, [npm, ...args], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 4 * 1024 * 1024,
    timeout: 180_000,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
  });
  if (result.error) throw result.error;
  const output = result.stdout + '\n' + result.stderr;
  assert.equal(result.status === 0, success, output);
  return output;
};

// Exercise the real package, including npm's bin resolution, in an unrelated project.
const cli = (args, success) =>
  run(sandbox, ['exec', '--yes', '--package=' + pack, '--', name, ...args], success);
try {
  assert.equal(homepage, site.origin);
  if (site.repository) {
    assert.equal(repository.url, 'git+' + site.repository + '.git');
    assert.equal(repository.directory, 'packages/create-grantha');
    assert.equal(bugs.url, site.repository + '/issues');
  }
  assert.equal(installCommand, 'npx ' + name + '@latest');
  const digest = createHash('sha256')
    .update(await readFile(pack))
    .digest('hex');
  assert.equal((await readFile(pack + '.sha256', 'utf8')).split(' ')[0], digest);
  const help = cli(['--help']);
  assert.match(help, /--spec/);
  assert.match(help, /--example/);
  assert.match(
    cli(['invalid-flags', '--example', '--spec', 'any.yaml', '--no-install'], false),
    /either --example or --spec/
  );
  assert.ok(help.includes(site.brand) && help.includes(installCommand));
  assert.ok(cli(['--version']).split(/\r?\n/).includes(version));
  cli(['grantha-starter', '--example', '--no-install']);
  const starter = await makeStarter();
  assert.ok(
    !Object.keys(starter).some((path) =>
      /^(website|app\/(api|pricing|privacy|feedback)|\.grantha)\//.test(path)
    )
  );
  assert.ok(!starter['package-lock.json'].includes('node_modules/postgres"'));
  assert.ok(!starter['package-lock.json'].includes('node_modules/@tanstack/'));
  assert.ok(!starter['package.json'].includes('"inbox"'));
  assert.ok(!JSON.stringify(starter).includes('GRANTHA_DATABASE_URL'));
  const vayu = JSON.parse(starter['vayu-ui.config.json']);
  assert.equal(vayu.uiPath, 'ui');
  assert.ok(starter[vayu.tokensFile].includes('@theme inline'));
  assert.match(starter['ui/VAYU-LICENSE'], /MIT License[\s\S]*Rugved1652/);
  for (const [slug, item] of Object.entries(vayu.installed)) {
    const name = slug.replace(/(^|-)([a-z])/g, (_, prefix, letter) =>
      prefix === '' && item.type === 'hook' ? letter : letter.toUpperCase()
    );
    const path =
      item.type === 'hook' ? 'ui/hooks/' + name + '.ts' : 'ui/components/' + name + '/index.ts';
    assert.ok(starter[path], 'Missing Vayu UI source ' + path);
  }
  assert.ok(starter['lib/content/loader.mjs'] && starter['mdx-components.tsx']);
  assert.ok(starter['content/reference/index.mdx'] && starter['scripts/serve.mjs']);
  assert.ok(starter['lib/demo/socket.mjs'] && starter['lib/demo/mcp.ts']);
  assert.match(starter['content/home/index.mdx'], /<DemoLinks/);
  for (const version of ['v1', 'v2']) {
    for (const language of ['', 'hi/']) {
      assert.match(
        starter['examples/docs/' + version + '/' + language + 'events.mdx'],
        /<QuickTry id="testWebhook"/
      );
    }
  }
  assert.ok(
    !Object.keys(starter).some(
      (name) =>
        name.startsWith('website/') || name.startsWith('app/examples/') || name === 'PUBLISHING.md'
    )
  );
  const generated = join(sandbox, 'grantha-starter');
  for (const [file, expected] of Object.entries(starter)) {
    assert.equal(await readFile(join(generated, file), 'utf8'), expected, 'CLI differs in ' + file);
  }
  const actual = await readdir(generated, {
    recursive: true,
    withFileTypes: true,
  });
  assert.equal(actual.filter((item) => item.isFile()).length, Object.keys(starter).length);
  assert.match(cli(['grantha-starter', '--no-install'], false), /new or empty/);
  await writeFile(join(sandbox, 'bad.yaml'), 'openapi: 2.0\n');
  cli(['invalid', '--spec', 'bad.yaml', '--no-install'], false);
  assert.ok(!(await readdir(sandbox)).includes('invalid'));
  cli(['--yes', '--no-install']);
  assert.ok((await readdir(sandbox)).includes('my-api-docs'));
  console.log('CLI version, help, defaults, starter contents and safe failure paths passed.');
  const spec = resolve('tests/fixtures/books/openapi.yaml');
  cli(['library site', '--spec', spec]);
  const library = join(sandbox, 'library site');
  const imported = await readFile(join(library, 'content/openapi.json'), 'utf8');
  assert.equal(JSON.parse(imported).info.title, 'Library API');
  assert.ok(!imported.includes('./book.yaml'));
  const manifest = JSON.parse(await readFile(join(library, 'package.json'), 'utf8'));
  assert.equal(manifest.name, 'library-site');
  assert.ok((await readdir(library)).includes('node_modules'));
  assert.match(run(library, ['run', 'check:spec']), /Library API/);
  console.log('Installed the locked dependencies and validated a bundled OpenAPI project.');
  await verifyAuthoring(library);
  await verifyEditions(library, run);
} finally {
  await rm(sandbox, { recursive: true, force: true });
}
