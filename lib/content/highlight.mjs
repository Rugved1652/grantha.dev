import { bundledLanguages, codeToHast } from 'shiki';
import { visit } from 'unist-util-visit';

const themes = { light: 'github-light', dark: 'github-dark' };

// Highlight at compile time. Shiki loads only the grammars the document uses.
// Keep the original text nodes and whitespace available to the copy button.
const highlight = async (pre, code) => {
  const raw = code.children[0]?.value;
  if (typeof raw !== 'string') return;
  const language = code.properties.className
    ?.find((name) => name.startsWith('language-'))
    ?.slice(9);
  const lang = Object.hasOwn(bundledLanguages, language) ? language : 'text';
  const title = code.data?.meta?.match(/(?:^|\s)title=(["'])(.*?)\1/)?.[2];
  const result = await codeToHast(raw.replace(/\n$/, ''), { lang, themes, defaultColor: false });
  const block = result.children[0];
  pre.properties = { ...block.properties, title, 'data-language': language };
  pre.children = block.children;
};

const rehypeGrantha = () => async (tree) => {
  const blocks = [];
  visit(tree, 'element', (node) => {
    const code = node.children[0];
    if (node.tagName === 'pre' && code?.tagName === 'code') blocks.push(highlight(node, code));
  });
  await Promise.all(blocks);
};

export default rehypeGrantha;
