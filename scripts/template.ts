import { lstat, readFile, realpath } from 'node:fs/promises';
import { resolve } from 'node:path';

const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
const readJson = async (name: string) => JSON.parse(await readFile(name, 'utf8'));
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const starterFiles = new Map([
  ['.gitignore', 'gitignore.txt'],
  ['.prettierignore', 'prettierignore.txt'],
  ['app/(default)/page.tsx', 'app/page.tsx'],
  ['grantha.config.ts', 'grantha.config.ts'],
  ['content/home/index.mdx', 'content/home/index.mdx'],
  ['content/docs/introduction.mdx', 'content/docs/introduction.mdx'],
  ['README.md', 'README.md'],
  ['CONTRIBUTING.md', 'CONTRIBUTING.md'],
]);
const starterName = 'grantha-starter';
// The product site's forms and inbox are not part of a documentation project.
const websitePackages = [
  '@hookform/resolvers',
  '@standard-schema/utils',
  '@tanstack/query-core',
  '@tanstack/react-query',
  'postgres',
  'react-hook-form',
];

const templateFile = async (source: string) => {
  if (
    !source ||
    source.startsWith('/') ||
    source.split('/').some((part) => !part || part === '.' || part === '..') ||
    /[\\:]/.test(source) ||
    !(await lstat(source)).isFile() ||
    (await realpath(source)) !== resolve(source)
  ) {
    throw Error('Unexpected package file ' + source);
  }
  return decoder.decode(await readFile(source));
};

// Only these UTF-8 files enter the npm package. The website never builds a starter.
export const makeStarter = async () => {
  const files: Record<string, string> = Object.create(null);
  const shared = (await readFile('starter/shared-files.txt', 'utf8')).trim().split(/\r?\n/);
  for (const name of [...shared, ...starterFiles.keys()]) {
    const override = starterFiles.get(name);
    const source = override ? 'starter/' + override : name;
    if (Object.hasOwn(files, name)) throw Error('Repeated template entry ' + name);
    files[name] = await templateFile(source);
  }
  const pkg = await readJson('package.json');
  const lock = await readJson('package-lock.json');
  pkg.name = starterName;
  pkg.description = 'API documentation with Grantha.dev, Vayu UI, OpenAPI and MDX.';
  // Generated sites have their own homepage, source repository and issue tracker.
  delete pkg.homepage;
  delete pkg.repository;
  delete pkg.bugs;
  pkg.scripts = Object.fromEntries(
    [
      'dev',
      'build',
      'start',
      'lint',
      'typecheck',
      'test',
      'check:spec',
      'import:spec',
      'export',
      'test:static',
      'verify',
      'format',
      'format:check',
    ].map((name) => [name, pkg.scripts[name]])
  );
  delete pkg.devDependencies.esbuild;
  for (const name of websitePackages) {
    delete pkg.dependencies[name];
    delete lock.packages['node_modules/' + name];
  }
  // ESLint also needs Zod in development.
  delete pkg.dependencies.zod;
  lock.packages['node_modules/zod'].dev = true;
  lock.name = pkg.name;
  lock.packages[''].name = pkg.name;
  lock.packages[''].dependencies = pkg.dependencies;
  lock.packages[''].devDependencies = pkg.devDependencies;
  files['package.json'] = json(pkg);
  files['package-lock.json'] = json(lock);
  return files;
};
