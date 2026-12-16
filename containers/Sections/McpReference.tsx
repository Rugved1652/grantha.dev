import Link from 'next/link';
import type { ReactNode } from 'react';
import { Cable, ChevronRight, ArrowUpRight, ArrowDown } from 'lucide-react';
import type { Mcp, McpEntry, McpSection, ResourceDetail } from '@/Types/resources.types';
import type { Operation } from '@/Types/openapi.types';
import type { Translate } from '@/lib/languages';
import type { Node } from '@/lib/openapi/values';
import { mcpActions, toolContract } from '@/lib/openapi/mcp';
import { pointer } from '@/lib/openapi/explorer';
import { mcpAllowed } from '@/api/services/mcpSandbox';
import { DocsLink } from '@/ui/components/DocsLink';
import { Description } from '@/ui/components/Description';
import { ResourceCode } from '@/ui/components/ResourceCode';
import { Copy } from '@/ui/components/Copy';
import { Method } from '@/ui/components/Method';
import { SchemaFields } from './SchemaFields';
import { SchemaView } from './SchemaView';
import { McpAddress, McpPlayground } from './McpPlayground';

const McpItem = ({ item, op, t }: { item: McpEntry; op?: Operation; t: Translate }) => (
  <>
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
  </>
);

interface Props {
  mcp: Mcp;
  demoUrl?: string;
  operations: Operation[];
  heading: ReactNode;
  entries: ResourceDetail[];
  detail?: ResourceDetail;
  document: Node;
  t: Translate;
}

export const McpReference = ({
  mcp,
  demoUrl,
  operations,
  heading,
  entries,
  detail,
  document,
  t,
}: Props) => {
  const tools = new Map(operations.filter((op) => !op.mcpHidden).map((op) => [op.id, op]));
  const groups = [
    ['Tools', 'tools'],
    ['Resources', 'resources'],
    ['Prompts', 'prompts'],
  ] as const;
  const section = detail?.section as McpSection | undefined;
  const item = detail && section ? mcp[section][detail.index] : undefined;
  const source =
    section && item ? pointer('x-mcp', section, String(item.sourceIndex)) : pointer('x-mcp');
  const servers = mcp.servers
    .map(({ url }) => ({ url, demo: url === demoUrl }))
    .filter((server) => mcpAllowed(server) && /^\d{4}-\d\d-\d\d$/.test(mcp.protocol));
  const actions = mcpActions(mcp, document, detail);
  return (
    <>
      <article className="manual protocolManual">
        {heading}
        {item && detail ? (
          <>
            <div className="endpoint">
              <Method method={detail.badge} />
              <code dir="ltr">{item.name}</code>
              <Copy label={t('Copy {name}', { name: item.name })} value={item.name} />
            </div>
            <McpItem
              item={item}
              op={section === 'tools' ? tools.get(item.name) : undefined}
              t={t}
            />
          </>
        ) : (
          <section className="mcpServer">
            <div className="resourceTitle">
              <Cable size={19} aria-hidden="true" />
              <h2>{mcp.title || t('Server details')}</h2>
              {mcp.protocol && <span>{t('Protocol {version}', { version: mcp.protocol })}</span>}
            </div>
            <Description>{mcp.description}</Description>
            {mcp.capabilities.length > 0 && (
              <div className="specPills">
                <strong>{t('Capabilities')}</strong>
                {mcp.capabilities.map((key) => (
                  <span key={key}>{key}</span>
                ))}
              </div>
            )}
          </section>
        )}
        {mcp.servers.map((server, index) => (
          <div key={index} className="mcpServer">
            <McpAddress url={server.url} />
            <Description>{server.description}</Description>
          </div>
        ))}
        <div className="operationDocs">
          <DocsLink link={{ url: '/specification' + source, description: t('View in OpenAPI') }} />
          <DocsLink link={mcp.docs} />
          {!!actions.length && (
            <a className="jump" href="#playground">
              {t('Playground')}
              <ArrowDown size={14} />
            </a>
          )}
        </div>
        {!servers.length && (
          <p className="resourceNote">
            {t(
              'These definitions come from the API specification. Grantha does not connect to this server.'
            )}
          </p>
        )}
        {item &&
          section === 'tools' &&
          [true, false].map((input) => {
            const { schema, json } = toolContract(item, document, input);
            if (!schema || !json) return null;
            const label = t(input ? 'Arguments' : 'Result');
            return (
              <section key={label}>
                <h2>{label}</h2>
                <SchemaView label={label} value={json} json>
                  <SchemaFields t={t} items={schema.fields.length ? schema.fields : [schema]} />
                </SchemaView>
              </section>
            );
          })}
        {!detail && (
          <>
            <nav className="resourceJumps" aria-label={t('MCP sections')}>
              {groups.map(
                ([name, key]) =>
                  mcp[key].length > 0 && (
                    <a key={key} href={'#' + key}>
                      {t(name)}
                      <span>{mcp[key].length}</span>
                    </a>
                  )
              )}
            </nav>
            {groups.map(
              ([name, key]) =>
                mcp[key].length > 0 && (
                  <section id={key} key={key}>
                    <h2 className="sectionName">
                      {t(name)}
                      <span>{mcp[key].length}</span>
                    </h2>
                    {entries
                      .filter((entry) => entry.section === key)
                      .map((entry) => {
                        const target = mcp[key][entry.index];
                        return (
                          <article key={entry.url} className="resourceCard">
                            <div className="resourceTitle">
                              <h3>
                                <Link href={entry.url}>
                                  {entry.title}
                                  <ArrowUpRight size={14} />
                                </Link>
                              </h3>
                              {target.title && <code>{target.name}</code>}
                              <Copy
                                label={t('Copy {name}', { name: target.name })}
                                value={target.name}
                              />
                            </div>
                            <McpItem
                              item={target}
                              op={key === 'tools' ? tools.get(target.name) : undefined}
                              t={t}
                            />
                          </article>
                        );
                      })}
                  </section>
                )
            )}
          </>
        )}
      </article>
      {actions.length > 0 && (
        <div id="playground">
          <McpPlayground
            key={detail?.url ?? 'mcp'}
            servers={servers}
            actions={actions}
            protocol={mcp.protocol}
          />
        </div>
      )}
    </>
  );
};
