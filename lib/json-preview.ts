import { english, type Translate } from './languages';
import {
  applyEdits,
  format,
  parseTree,
  printParseErrorCode,
  type Node,
  type ParseError,
} from 'jsonc-parser';

interface JsonPreview {
  root?: Node;
  pretty?: string;
  error?: string;
}

// Very large or deeply nested documents still get a raw view, copy and download.
const manageable = (root: Node) => {
  const remaining = [{ node: root, depth: 0 }];
  let size = 0;
  while (remaining.length) {
    const item = remaining.pop();
    if (!item || ++size > 5000 || item.depth > 48) return false;
    for (const node of item.node.children ?? []) remaining.push({ node, depth: item.depth + 1 });
  }
  return true;
};

const syntaxMessage = (text: string, { error, offset }: ParseError, t: Translate) => {
  const lines = text.slice(0, offset).split(/\r\n|\r|\n/);
  const reason = printParseErrorCode(error)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase();
  return t('Invalid JSON at line {line}, column {column} ({reason}).', {
    line: lines.length,
    column: (lines.at(-1)?.length ?? 0) + 1,
    reason: t(reason),
  });
};

export const jsonPreview = (text: string, t: Translate = english): JsonPreview => {
  let valid = true;
  try {
    JSON.parse(text);
  } catch {
    valid = false;
  }
  const fallback = valid ? {} : { error: t('Invalid JSON. Check the request syntax.') };
  if (text.length > 128 * 1024) return fallback;
  try {
    const issues: ParseError[] = [];
    const root = parseTree(text, issues, { disallowComments: true, allowTrailingComma: false });
    if (!valid) return issues[0] ? { error: syntaxMessage(text, issues[0], t) } : fallback;
    if (!root || issues.length || !manageable(root)) return fallback;
    // Change whitespace only. Parsing and reserializing can round 64-bit IDs.
    const edits = format(text, undefined, { tabSize: 2, insertSpaces: true, eol: '\n' });
    return { root, pretty: applyEdits(text, edits).trim() };
  } catch {
    return fallback;
  }
};
