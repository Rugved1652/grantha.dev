import { bundle, type FileInfo } from '@apidevtools/json-schema-ref-parser';
import { dirname, isAbsolute, relative, extname } from 'node:path';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { isLiteral, encodeReferences } from './references';
import { parseSpec } from './catalog';

export const importSpec = async (source: string, destination: string, overwrite = false) => {
  const path = await realpath(source);
  const directory = dirname(path);
  // Only the explicit import command reads sibling files. A site build never resolves remote URLs.
  const bundled = await bundle(path, {
    resolveExcludedPathMatcher: isLiteral,
    bundle: { excludedPathMatcher: isLiteral },
    resolve: {
      http: false,
      file: {
        canRead: (file: FileInfo) => !file.url.includes('://') || file.url.startsWith('file://'),
        read: async (file: FileInfo) => {
          const local = await realpath(
            file.url.startsWith('file:') ? fileURLToPath(file.url) : decodeURIComponent(file.url)
          );
          const rel = relative(directory, local);
          if (
            isAbsolute(rel) ||
            rel.startsWith('..') ||
            !['.json', '.yml', '.yaml'].includes(extname(local).toLowerCase())
          ) {
            throw Error('References must be JSON or YAML files under the spec directory.');
          }
          return readFile(local);
        },
      },
    },
  });
  encodeReferences(bundled);
  const contents = JSON.stringify(bundled, null, 2) + '\n';
  const { catalog } = await parseSpec(contents);
  await writeFile(destination, contents, { flag: overwrite ? 'w' : 'wx' });
  return catalog;
};
