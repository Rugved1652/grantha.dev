import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

await mkdir('dist', { recursive: true });
const packed = spawnSync(
  process.execPath,
  [process.env.npm_execpath, 'pack', './packages/create-grantha', '--pack-destination', 'dist'],
  { stdio: 'inherit' }
);
if (packed.error) throw packed.error;
if (packed.status !== 0) process.exit(packed.status ?? 1);
const { name, version } = JSON.parse(
  await readFile('packages/create-grantha/package.json', 'utf8')
);
const filename = name + '-' + version + '.tgz';
const digest = createHash('sha256')
  .update(await readFile('dist/' + filename))
  .digest('hex');
await writeFile('dist/' + filename + '.sha256', digest + '  ' + filename + '\n');
console.log('CLI ready at dist/' + filename);
