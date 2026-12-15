import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(import.meta.resolve('next/dist/bin/next'));
const build = spawnSync(process.execPath, [cli, 'build', ...process.argv.slice(2)], {
  env: { ...process.env, GRANTHA_STATIC: '1' },
  stdio: 'inherit',
});
if (build.error) throw build.error;
process.exitCode = build.status ?? 1;
