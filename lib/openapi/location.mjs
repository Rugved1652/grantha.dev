import { existsSync, readdirSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

export const importedSpec = 'content/openapi.json';
export const versionsDirectory = 'content/openapi';
export const validVersion = (id) =>
  typeof id === 'string' &&
  !['operations', 'constructor', 'prototype'].includes(id) &&
  /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(id);

// A project with one API can still publish versioned MDX. Only v-number
// directories are implicit versions. Names like "overview" remain normal slugs.
export const isVersionFolder = (name) => /^v\d+(?:[._-][a-zA-Z0-9]+)*$/.test(name);
const singleDocument = (file) => {
  const directory = join(process.cwd(), 'content', 'docs');
  const items = (existsSync(directory) ? readdirSync(directory, { withFileTypes: true }) : [])
    .filter((entry) => entry.isDirectory() && isVersionFolder(entry.name))
    .map((entry) => ({ id: entry.name, spec: file }))
    .sort((a, b) => b.id.localeCompare(a.id, 'en', { numeric: true }));
  return { file, demo: false, items, active: items[0]?.id ?? '' };
};

const versionFiles = () => {
  if (!existsSync(versionsDirectory)) return [];
  return readdirSync(versionsDirectory, { withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && !entry.name.startsWith('.') && /\.(json|ya?ml)$/.test(entry.name)
    )
    .map(({ name }) => ({
      id: basename(name, extname(name)),
      spec: versionsDirectory + '/' + name,
    }))
    .sort((a, b) => b.id.localeCompare(a.id, 'en', { numeric: true }));
};

/** @param {import('../../Types/documentation.types').DocumentationConfig['versions']} [versions] */
export const selectSpec = (versions) => {
  const configured = process.env.GRANTHA_SPEC ?? process.env.LIPI_SPEC ?? process.env.ATLAS_SPEC;
  if (configured) return singleDocument(configured);
  const singles = ['openapi.yaml', 'openapi.yml', 'openapi.json'].filter((file) =>
    existsSync(join(process.cwd(), 'content', file))
  );
  const discovered = versionFiles();
  if (versions || discovered.length) {
    if (!versions && singles.length)
      throw Error(
        'Found a single spec and version files. Configure documentation.versions or select one GRANTHA_SPEC.'
      );
    const items = versions?.items ?? discovered;
    if (!items.length) throw Error('Add a version to documentation.versions.items.');
    const active = versions?.default ?? items[0].id;
    const resolved = items.map((item) => {
      if (!validVersion(item.id))
        throw Error('Invalid API version ID. Use a path segment such as v1 or v2-beta.');
      const matching = discovered.filter(({ id }) => id === item.id);
      const shared =
        !discovered.length && singles.length === 1 ? 'content/' + singles[0] : undefined;
      if ((!versions || !item.spec) && matching.length !== 1 && !shared)
        throw Error(
          'Expected one YAML or JSON file in content/openapi for version ' + item.id + '.'
        );
      const spec = item.spec ?? matching[0]?.spec ?? shared;
      if (typeof spec !== 'string' || !/\.(json|ya?ml)$/.test(spec) || spec.includes('://'))
        throw Error('Set a local JSON or YAML spec for version ' + item.id + '.');
      return { ...item, spec };
    });
    const file = resolved.find(({ id }) => id === active)?.spec;
    if (!file) throw Error('documentation.versions.default must match a configured version.');
    return { file, demo: false, items: resolved, active };
  }
  if (singles.length > 1)
    throw Error('Found multiple OpenAPI files. Set GRANTHA_SPEC to the one you want to publish.');
  if (singles.length) return singleDocument('content/' + singles[0]);
  return {
    file: 'examples/grantha.yaml',
    demo: true,
    active: 'v1',
    items: [
      { id: 'v1', label: 'v1.0', spec: 'examples/grantha.yaml', latest: true },
      { id: 'v2', label: 'v2.0', spec: 'examples/grantha-v2.yaml', preview: true },
    ],
  };
};
