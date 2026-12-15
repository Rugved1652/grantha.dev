import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { relative } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { createProject } from './create';

const usage = `Create a Grantha.dev documentation site with OpenAPI, MDX and Vayu UI

  npx create-grantha@latest [directory] [options]

  --example              Start with the complete working example (default)
  --spec <file>          Import local OpenAPI 3.0–3.2 or Swagger 2.0 in JSON or YAML
  --no-install           Skip npm ci and print the install command
  -y, --yes              Use my-api-docs if no directory is supplied
  -h, --help             Show this help
  -v, --version          Show the CLI version

Examples

  npx create-grantha@latest my-docs --example
  npx create-grantha@latest docs --spec ./openapi.yaml
  npx create-grantha@latest . --no-install

Choose a new or empty directory. Without --spec the local sandbox is ready to run.`;

const ask = async () => {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question('Project directory (my-api-docs) ')).trim();
  } finally {
    rl.close();
  }
};

// Only fixed npm arguments go to the shell on Windows. The directory is set through cwd.
const install = (cwd: string) => {
  const npm = process.env.npm_execpath;
  const args = ['ci', '--no-fund'];
  const result =
    npm && /npm-cli\.js$/i.test(npm)
      ? spawnSync(process.execPath, [npm, ...args], { cwd, stdio: 'inherit' })
      : spawnSync('npm', args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.error || result.status !== 0)
    throw Error(
      'Files are ready in ' +
        cwd +
        '. Installation did not finish. Run npm ci in that directory to retry.'
    );
};

const main = async () => {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      spec: { type: 'string' },
      example: { type: 'boolean' },
      'no-install': { type: 'boolean' },
      'skip-install': { type: 'boolean' },
      yes: { type: 'boolean', short: 'y' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });
  if (values.help) return console.log(usage);
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  if (values.version) return console.log(pkg.version);
  if (positionals.length > 1 || values.spec === '') throw Error(usage);
  if (values.example && values.spec) throw Error('Choose either --example or --spec <file>.');
  let folder = positionals[0];
  if (!folder && !values.yes && process.stdin.isTTY) folder = await ask();
  const starter = JSON.parse(await readFile(new URL('./starter.json', import.meta.url), 'utf8'));
  const target = await createProject(starter, folder || 'my-api-docs', values.spec);
  console.log('\nCreated a Grantha.dev site in', target);
  const skip = values['no-install'] || values['skip-install'];
  if (!skip) install(target);
  const path = relative(process.cwd(), target);
  console.log('\nStart your site\n');
  if (path)
    console.log(
      '  cd',
      /^[\w./\\-]+$/.test(path)
        ? path
        : process.platform === 'win32'
          ? JSON.stringify(path)
          : "'" + path.replaceAll("'", "'\\''") + "'"
    );
  if (skip) console.log('  npm ci');
  console.log('  npm run dev\n');
  console.log('Edit content/home/index.mdx and content/docs/ to write your guides.');
  console.log(
    values.spec
      ? 'Your bundled API is in content/openapi.json.'
      : 'Add content/openapi.yaml or run npm run import:spec -- ./path/to/openapi.json.'
  );
  if (!values.spec)
    console.log(
      'Open /reference to try HTTP and webhooks, /websockets for events, or /mcp for tools. Use grantha_demo for protected calls.'
    );
  console.log(
    'Edit navigation in grantha.config.ts and the playground introduction in content/reference/index.mdx.'
  );
  console.log('Read the guide at https://grantha.dev/guides/quickstart');
};

try {
  await main();
} catch (error) {
  console.error('create-grantha:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
