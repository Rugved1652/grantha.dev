import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { importSpec } from '../lib/openapi/import';
import {
  importedSpec,
  selectSpec,
  validVersion,
  versionsDirectory,
} from '../lib/openapi/location.mjs';
import { documentation } from '../grantha.config';

const usage = 'Usage: npm run import:spec -- path/to/openapi.yaml [--version v2] [--force]';
try {
  const {
    positionals,
    values: { force, version },
  } = parseArgs({
    allowPositionals: true,
    options: { force: { type: 'boolean' }, version: { type: 'string' } },
  });
  if (positionals.length !== 1) throw Error(usage);
  let target = importedSpec;
  if (version !== undefined) {
    if (!validVersion(version)) throw Error('Expected a version ID like v2 or v3-beta.');
    if (
      !documentation.versions &&
      ['json', 'yml', 'yaml'].some((ext) => existsSync('content/openapi.' + ext))
    )
      throw Error('Move your current spec into content/openapi/ with a versioned filename first.');
    if (['yaml', 'yml'].some((ext) => existsSync(join(versionsDirectory, version + '.' + ext))))
      throw Error(
        'There is already a YAML file for this version. Choose a different version or move the file.'
      );
    mkdirSync(versionsDirectory, { recursive: true });
    target = join(versionsDirectory, version + '.json');
  } else {
    const { file, demo, items } = selectSpec(documentation.versions);
    if (!demo && (items.length || file !== target))
      throw Error('Another spec is active at ' + file + '. Select one source or pass --version.');
  }
  if (existsSync(target) && !force)
    throw Error(target + ' already exists. Pass --force to replace it.');
  const catalog = await importSpec(positionals[0], target, force);
  console.log(
    'Imported',
    catalog.title,
    'with',
    catalog.operations.length,
    'operations into',
    target
  );
  if (version && documentation.versions)
    console.log('Check documentation.versions in grantha.config.ts includes this file.');
  console.log('Run npm run dev or restart your development server to preview it.');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
