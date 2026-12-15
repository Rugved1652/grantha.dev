import {
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
  cp,
  rmdir,
} from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { importSpec } from '../../../lib/openapi/import';
import { importedSpec } from '../../../lib/openapi/location.mjs';

const projectName = (folder: string) => {
  const name = basename(folder)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return name && !['node-modules', 'favicon-ico'].includes(name)
    ? name.slice(0, 200)
    : 'my-api-docs';
};

type StarterFiles = Readonly<Record<string, string>>;

const writeStarter = async (files: StarterFiles, stage: string, name: string) => {
  for (const [entry, contents] of Object.entries(files)) {
    const parts = entry.split('/');
    if (
      typeof contents !== 'string' ||
      parts.some((p) => !p || p === '.' || p === '..' || /[\\:]/.test(p))
    )
      throw Error('Invalid starter entry ' + entry);
    const dest = join(stage, ...parts);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, contents, { flag: 'wx' });
  }
  for (const filename of ['package.json', 'package-lock.json']) {
    const file = join(stage, filename);
    const manifest = JSON.parse(await readFile(file, 'utf8'));
    manifest.name = name;
    if (filename === 'package-lock.json') manifest.packages[''].name = name;
    await writeFile(file, JSON.stringify(manifest, null, 2) + '\n');
  }
};

const targetIsEmpty = async (target: string) => {
  try {
    const stat = await lstat(target);
    if (stat.isDirectory() && !(await readdir(target)).length) return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
  throw Error('EEXIST: Choose a new or empty directory. No files were changed in ' + target);
};

export const createProject = async (files: StarterFiles, folder: string, spec?: string) => {
  const target = resolve(folder);
  const existing = await targetIsEmpty(target);
  const stage = await mkdtemp(join(tmpdir(), 'grantha-new-'));
  try {
    await writeStarter(files, stage, projectName(target));
    if (spec) {
      const catalog = await importSpec(resolve(spec), join(stage, importedSpec));
      console.log('Validated', catalog.title, 'with', catalog.operations.length, 'operations.');
    }
    if (!existing) {
      await mkdir(dirname(target), { recursive: true });
      await mkdir(target);
    }
    try {
      for (const item of await readdir(stage)) {
        await cp(join(stage, item), join(target, item), {
          recursive: true,
          force: false,
          errorOnExist: true,
        });
      }
    } catch (error) {
      // Never remove a non-empty target, including files another process may have created.
      if (!existing) await rmdir(target).catch(() => {});
      throw error;
    }
    return target;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
};
