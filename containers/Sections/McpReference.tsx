import Link from 'next/link';
import { Cable, ChevronRight, ArrowUpRight } from 'lucide-react';
import type { Mcp, McpEntry } from '@/Types/resources.types';
import type { Operation } from '@/Types/openapi.types';
import type { Translate } from '@/lib/languages';
import { DocsLink } from '@/ui/components/DocsLink';
import { Description } from '@/ui/components/Description';
import { ResourceCode } from '@/ui/components/ResourceCode';
import { Copy } from '@/ui/components/Copy';
import { McpAddress, McpPlayground } from './McpPlayground';

const McpItem = ({ item, op, t }: { item: McpEntry; op?: Operation; t: Translate }) => (
  <article className="resourceCard">
    <div className="resourceTitle">
      <h3>{item.title || item.name}</h3>
      {item.title && <code>{item.name}</code>}
      <Copy label={t('Copy {name}', { name: item.name })} value={item.name} />
    </div>
    <Description>{item.description}</Description>
    {(item.tags.length > 0 || item.mimeType) && (
      <div className="specPills">
        {item.tags.map((tag, index) => (
          <span key={index}>{tag}</span>
        ))}
        {item.mimeType && <span>{item.mimeType}</span>}
      </div>
    )}
    {item.uri && (
      <div className="copyLine">
        <code>{item.uri}</code>
        <Copy label="Copy URI" value={item.uri} />
      </div>
    )}
    {item.arguments.length > 0 && (
      <dl className="promptArguments">
        {item.arguments.map((arg, index) => (
          <div key={index}>
            <dt>
              <code>{arg.name}</code> <span>{t(arg.required ? 'Required' : 'Optional')}</span>
            </dt>
            <dd>{arg.description}</dd>
          </div>
        ))}
      </dl>
    )}
    {(
      [
        ['Input schema', item.input],
        ['Output schema', item.output],
        ['Security requirements', item.security],
      ] as const
    ).map(
      ([name, source]) =>
        source && (
          <details className="mcpSchema" key={name}>
            <summary>
              <ChevronRight size={15} />
              {t(name)}
            </summary>
            <ResourceCode
              label="JSON"
              code={source}
              copyLabel={t('Copy {name}', { name: t(name) })}
            />
          </details>
        )
    )}
    {op && (
      <Link className="docsLink" href={op.url}>
        {op.title} <ArrowUpRight size={14} />
      </Link>
    )}
  </article>
);

export const McpReference = ({
  mcp,
  demoUrl,
  operations,
  t,
}: {
  mcp: Mcp;
  demoUrl?: string;
  operations: Operation[];
  t: Translate;
}) => {
  const tools = new Map(operations.filter((op) => !op.mcpHidden).map((op) => [op.id, op]));
  const groups = [
    ['Tools', mcp.tools],
    ['Resources', mcp.resources],
    ['Prompts', mcp.prompts],
  ] as const;
  return (
    <>
      <section className="resourceCard">
        <div className="resourceTitle">
          <Cable size={19} aria-hidden="true" />
          <h2>{mcp.title || t('Server details')}</h2>
          {mcp.protocol && <span>{t('Protocol {version}', { version: mcp.protocol })}</span>}
        </div>
        <Description>{mcp.description}</Description>
        {mcp.servers.map((server, index) => (
          <div key={index} className="mcpServer">
            <McpAddress url={server.url} />
            <Description>{server.description}</Description>
          </div>
        ))}
        {mcp.capabilities.length > 0 && (
          <div className="specPills">
            <strong>{t('Capabilities')}</strong>
            {mcp.capabilities.map((key) => (
              <span key={key}>{key}</span>
            ))}
          </div>
        )}
        <DocsLink link={mcp.docs} />
        {!demoUrl && (
          <p className="resourceNote">
            {t(
              'These definitions come from the API specification. Grantha does not connect to this server.'
            )}
          </p>
        )}
      </section>
      {demoUrl && <McpPlayground url={demoUrl} />}
      <nav className="resourceJumps" aria-label={t('MCP sections')}>
        {groups.map(
          ([name, items]) =>
            items.length > 0 && (
              <a key={name} href={'#' + name.toLowerCase()}>
                {t(name)} <span>{items.length}</span>
              </a>
            )
        )}
      </nav>
      {groups.map(
        ([name, items]) =>
          items.length > 0 && (
            <section id={name.toLowerCase()} key={name}>
              <h2 className="sectionName">
                {t(name)} <span>{items.length}</span>
              </h2>
              {items.map((item, index) => (
                <McpItem
                  item={item}
                  key={index}
                  op={name === 'Tools' ? tools.get(item.name) : undefined}
                  t={t}
                />
              ))}
            </section>
          )
      )}
    </>
  );
};
