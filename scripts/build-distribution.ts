import { mkdir, writeFile, copyFile, chmod, readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { makeStarter } from './template';

const pkg = 'packages/create-grantha';
const bin = pkg + '/bin/create-grantha.mjs';
const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const cli = JSON.parse(await readFile(pkg + '/package.json', 'utf8'));
if (cli.version !== version) throw Error('Match the site and CLI versions before packaging.');

const starter = await makeStarter();
await mkdir(pkg + '/bin', { recursive: true });
await copyFile('LICENSE', pkg + '/LICENSE');
await writeFile(pkg + '/bin/starter.json', JSON.stringify(starter));
await build({
  entryPoints: [pkg + '/src/cli.ts'],
  outfile: bin,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  banner: { js: '#!/usr/bin/env node' },
  external: Object.keys(cli.dependencies),
});
await chmod(bin, 0o755);
console.log('Built', bin, 'with', Object.keys(starter).length, 'starter files');
