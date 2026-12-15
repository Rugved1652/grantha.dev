import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

const documents = (directory) => {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true })
    .filter((item) => !item.name.startsWith('.') && item.name !== 'node_modules')
    .flatMap((item) => {
      const path = join(directory, item.name);
      if (item.isDirectory()) return documents(path);
      return item.isFile() && item.name.endsWith('.mdx') ? [path] : [];
    });
};

const portable = (from, to) => relative(from, to).split(sep).join('/');

// Both bundlers supply the loader context as 'this'. Track the directory even if
// empty so adding a first guide, moving a folder or deleting a file invalidates
// the collection. Generate static module imports in memory, never on disk.
export default function loadGuides(source) {
  const base = dirname(this.resourcePath);
  const directory = resolve(base, source.trim());
  this.addContextDependency(existsSync(directory) ? directory : dirname(directory));
  const imports = [];
  const entries = [];
  for (const file of documents(directory).sort()) {
    const name = 'document' + entries.length;
    const path = portable(directory, file);
    if (/[!?#\\]/.test(path))
      throw Error('Rename the MDX file to remove !, ?, # or backslash: ' + path);
    imports.push(
      'import * as ' + name + ' from ' + JSON.stringify('./' + portable(base, file)) + ';'
    );
    entries.push('[' + JSON.stringify(path) + ', ' + name + ']');
  }
  return imports.join('\n') + '\nexport default [' + entries.join(',\n') + '];';
}
