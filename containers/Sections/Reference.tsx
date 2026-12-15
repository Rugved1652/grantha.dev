import Link from 'next/link';
import { ChevronDown, ChevronRight, LockKeyhole, ArrowRight, ArrowLeft } from 'lucide-react';
import { english, type Translate } from '@/lib/languages';
import type { ReactNode } from 'react';
import { schemas } from './PayloadFields';
import { Incoming } from './Incoming';
import type { Entry, Operation } from '@/Types/openapi.types';
import {
  EndpointCommand,
  ParameterView,
  RequestBodyView,
  ResponseBodyView,
} from './ReferencePayload';
import { SchemaFields } from './SchemaFields';
import { DocsLink } from '@/ui/components/DocsLink';
import { pointer } from '@/lib/openapi/explorer';
import { destination } from '@/lib/authorization';
import { Copy } from '@/ui/components/Copy';
import { Method } from '@/ui/components/Method';
import { Description } from '@/ui/components/Description';
import { parameterGroups, toMarkdown } from '@/lib/reference';

export const Pager = ({
  previous,
  next,
  t = english,
}: {
  previous?: Entry;
  next?: Entry;
  t?: Translate;
}) => (
  <nav className="pager" aria-label={t('Adjacent pages')}>
    {previous && (
      <Link href={previous.url} rel="prev">
        <ArrowLeft size={16} />
        <span>
          <small>{t('Previous')}</small>
          {previous.title}
        </span>
      </Link>
    )}
    {next && (
      <Link href={next.url} rel="next">
        <span>
          <small>{t('Next')}</small>
          {next.title}
        </span>
        <ArrowRight size={16} />
      </Link>
    )}
  </nav>
);

interface ReferenceProps {
  op: Operation;
  home: string;
  prefix: string;
  referenceUrls: Map<string, string>;
  t?: Translate;
  children?: ReactNode;
}

export const Reference = ({
  op,
  home,
  prefix,
  referenceUrls,
  children,
  t = english,
}: ReferenceProps) => {
  const firstSuccess = op.responses.find(
    (response) => response.status.startsWith('2') && response.content.length
  );
  return (
    <>
      <div className="trail">
        <Link href={home}>{t('API Reference')}</Link>
        <ChevronRight size={13} />
        <span>{op.groupLabel ?? op.group}</span>
        <Copy label="Copy page as Markdown" text="Copy page" value={toMarkdown(op, t)} />
      </div>
      <h1>{op.title}</h1>
      {op.deprecated && <div className="notice">{t('Deprecated')}</div>}
      <div className="endpoint endpointActions">
        <div className="endpointPath">
          <Method method={op.method} />
          <code>{op.path}</code>
          <Copy label="Copy path" value={op.path} />
        </div>
        <a className="jump" href="#playground">
          {t('Try this endpoint')} <ArrowRight size={15} />
        </a>
        <EndpointCommand />
      </div>
      <div className="lead">
        <Description>{op.description}</Description>
      </div>
      <div className="operationDocs">
        <Link className="docsLink" href={prefix + '/specification' + pointer('paths', op.path)}>
          {t('View in OpenAPI')} <ChevronRight size={13} />
        </Link>
        {op.samples.length > 0 && (
          <Link className="docsLink" href={prefix + '/sdks#sample-' + encodeURIComponent(op.slug)}>
            {t('SDK examples')} <ChevronRight size={13} />
          </Link>
        )}
        <DocsLink link={op.docs} />
      </div>
      {children}
      {op.auth.length > 0 && (
        <section>
          <h2>{t('Authentication')}</h2>
          {op.auth.map((group, index) => (
            <div key={group.map((item) => item.id).join(',')}>
              {index > 0 && <div className="alternative">{t('or')}</div>}
              {!group.length && t('No credentials required')}
              {group.map((scheme) => (
                <div className="authInfo" key={scheme.id}>
                  <strong>
                    <LockKeyhole size={14} />
                    {scheme.id}
                  </strong>{' '}
                  <code>{destination(scheme)}</code>
                  <Description>{scheme.description}</Description>
                  {scheme.scopes?.length ? (
                    <div className="specPills">
                      <strong>{t('Scopes')}</strong>
                      {scheme.scopes.map((scope) => (
                        <span key={scope}>{scope}</span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ))}
        </section>
      )}
      {parameterGroups(op.parameters).map(({ key, label, items }, index) => (
        <section key={key} className="schemaSection">
          <div className="schemaHeading">
            <h2>{t(label)}</h2>
          </div>
          <ParameterView items={items} label={t(label)} withCommand={!op.body && index === 0}>
            <SchemaFields t={t} items={items} />
          </ParameterView>
        </section>
      ))}
      {op.body && (
        <RequestBodyView schemas={schemas(op.body.content, t)} required={op.body.required}>
          <Description>{op.body.description}</Description>
        </RequestBodyView>
      )}
      {op.responses.length > 0 && (
        <section className="responses schemaSection">
          <div className="schemaHeading">
            <h2>{t('Responses')}</h2>
          </div>
          {op.responses.map((response) => (
            <details key={response.status} className="responseDoc" open={response === firstSuccess}>
              <summary>
                <code data-code={response.status[0]}>{response.status}</code>
                <span>{response.description}</span>
                {response.content.length === 1 && (
                  <small className="docMime">
                    {response.content[0].mime}
                    {response.content[0].schema.type === 'object' && <span> · object</span>}
                  </small>
                )}
                <ChevronDown size={16} />
              </summary>
              {response.content.length ? (
                <ResponseBodyView
                  status={response.status}
                  items={response.content}
                  schemas={schemas(response.content, t)}
                />
              ) : (
                <p>{t('No response body.')}</p>
              )}
              {response.headers.length > 0 && (
                <div className="responseMeta">
                  <h3>{t('Response headers')}</h3>
                  <SchemaFields t={t} items={response.headers} />
                </div>
              )}
              {response.links.length > 0 && (
                <div className="responseMeta">
                  <h3>{t('Links')}</h3>
                  {response.links.map((link) => {
                    const target = referenceUrls.get(link.operationId);
                    return (
                      <div key={link.name}>
                        {target ? (
                          <Link className="docsLink" href={target}>
                            {link.name}
                            <ChevronRight size={13} />
                          </Link>
                        ) : (
                          <strong>{link.name}</strong>
                        )}
                        {link.operationRef && <code>{link.operationRef}</code>}
                        <Description>{link.description}</Description>
                      </div>
                    );
                  })}
                </div>
              )}
            </details>
          ))}
        </section>
      )}
      <Incoming items={op.callbacks} prefix={prefix} t={t} path={op.path} />
    </>
  );
};
