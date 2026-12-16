import { Fragment } from 'react';

const tokenPattern =
  /"(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|'[^']*'|\b(?:true|false|null|const|await|import|fetch|curl|requests|print)\b|-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b/g;
export const highlightLine = (line: string) => {
  const parts: React.ReactNode[] = [];
  let end = 0;
  for (const match of line.matchAll(tokenPattern)) {
    const [token] = match;
    const start = match.index;
    const next = start + token.length;
    const type = /^['"]/.test(token)
      ? line.slice(next).trimStart().startsWith(':')
        ? 'key'
        : 'string'
      : /^[-\d]/.test(token)
        ? 'number'
        : 'keyword';
    parts.push(
      <Fragment key={start}>
        {line.slice(end, start)}
        <span className={type}>{token}</span>
      </Fragment>
    );
    end = next;
  }
  parts.push(line.slice(end));
  return parts;
};

export const CodeBlock = ({ value, wrap = false }: { value: string; wrap?: boolean }) => {
  const lines = value.split('\n');
  const plain = value.length > 64000 || lines.length > 1000;
  return (
    <pre className="codeBlock" data-wrap={wrap} tabIndex={0}>
      <code>
        {plain
          ? value
          : lines.map((line, index) => (
              <span key={index} className="line">
                {highlightLine(line)}
                {index < lines.length - 1 ? '\n' : null}
              </span>
            ))}
      </code>
    </pre>
  );
};
