import { valueToEstree } from 'estree-util-value-to-estree';
import GithubSlugger, { slug } from 'github-slugger';
import { parse } from 'yaml';

// Emit a named export alongside the MDX component. Only explicitly public fields
// enter the index. Values are AST literals, never executable source strings.
const exportMetadata = (metadata) => ({
  type: 'mdxjsEsm',
  value: '',
  data: {
    estree: {
      type: 'Program',
      sourceType: 'module',
      body: [
        {
          type: 'ExportNamedDeclaration',
          specifiers: [],
          source: null,
          declaration: {
            type: 'VariableDeclaration',
            kind: 'const',
            declarations: [
              {
                type: 'VariableDeclarator',
                id: { type: 'Identifier', name: 'grantha' },
                init: valueToEstree(metadata),
              },
            ],
          },
        },
      ],
    },
  },
});

const frontmatter = (node, file) => {
  const data = node?.type === 'yaml' ? parse(node.value) : undefined;
  if (typeof data?.title !== 'string' || !data.title.trim())
    file.fail('Add a non-empty title to the YAML frontmatter.', node);
  if (data.description !== undefined && typeof data.description !== 'string')
    file.fail('Frontmatter description must be a string.', node);
  if (data.icon !== undefined && (typeof data.icon !== 'string' || !data.icon.trim()))
    file.fail('Frontmatter icon must be a non-empty string.', node);
  return {
    title: data.title.trim(),
    description: data.description?.trim() ?? '',
    ...(data.icon ? { icon: data.icon.trim() } : {}),
  };
};

const remarkGrantha = () => (tree, file) => {
  const meta = frontmatter(tree.children[0], file);
  const slugger = new GithubSlugger();
  const headings = [];
  const terms = [meta.title, meta.description];
  // Read only literal content. Expressions, imports, arbitrary props and code
  // samples are executable or implementation details, not index entries.
  const collect = (node, inPanel = false) => {
    if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'image') {
      const text = node.type === 'image' ? node.alt : node.value;
      if (text) terms.push(text);
      return text ?? '';
    }
    if (!node.children) return '';
    if (['Note', 'Details', 'Tab'].includes(node.name)) {
      const title = node.attributes.find((attr) => attr.name === 'title')?.value;
      if (typeof title === 'string') terms.push(title);
    }
    // A table-of-contents link must always lead to a visible heading. Still
    // index prose inside a collapsed section or an inactive language tab.
    const conditional = inPanel || node.name === 'Details' || node.name === 'Tabs';
    const text = node.children.map((child) => collect(child, conditional)).join('');
    if (node.type === 'heading' && !conditional && text.trim()) {
      const content = text.trim();
      const id = slugger.slug(slug(content) || 'section');
      node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id } };
      headings.push({ id, content, depth: node.depth });
    }
    return text;
  };
  collect(tree);
  tree.children.unshift(
    exportMetadata({
      ...meta,
      headings,
      text: terms.join(' ').replace(/\s+/g, ' ').trim(),
    })
  );
};

export default remarkGrantha;
