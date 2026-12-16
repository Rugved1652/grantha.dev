import Link from 'next/link';
import { ChevronDown, ArrowUpRight } from 'lucide-react';
import type { Translate } from '@/lib/languages';
import type { IncomingOperation } from '@/Types/openapi.types';
import { pointer } from '@/lib/openapi/explorer';
import { Description } from '@/ui/components/Description';
import { DocsLink } from '@/ui/components/DocsLink';
import { Method } from '@/ui/components/Method';
import { SchemaFields } from './SchemaFields';
import { schemas } from './PayloadFields';
import { ResponseBodyView } from './ReferencePayload';

interface Props {
  items: IncomingOperation[];
  t: Translate;
  prefix: string;
  path?: string;
}

export const Incoming = ({ items, t, prefix, path }: Props) => {
  if (!items.length) return null;
  return (
    <section className="incoming schemaSection" id={path ? 'callbacks' : 'webhooks'}>
      <h2>{t(path ? 'Callbacks' : 'Incoming webhooks')}</h2>
      <p className="inboundHint">
        {t(
          'Your server receives these requests. Review the payload and the response your handler should return.'
        )}
      </p>
      {items.map(({ name, method, pattern, title, description, body, responses, docs }, i) => (
        <details key={i} className="inboundCard" open={!i}>
          <summary>
            <Method method={method} />
            <h3>{name}</h3>
            <ChevronDown size={16} />
          </summary>
          <div>
            {title && title !== name && <strong>{title}</strong>}
            <Description>{description}</Description>
            {pattern && (
              <div className="endpoint">
                <code>{pattern}</code>
              </div>
            )}
            <div className="docLinks">
              <Link
                className="docsLink"
                href={
                  prefix +
                  '/specification' +
                  (path ? pointer('paths', path) : pointer('webhooks', name))
                }
              >
                {t('View in OpenAPI')}
                <ArrowUpRight size={14} />
              </Link>
              <DocsLink link={docs} />
            </div>
            {body && (
              <>
                <h4>
                  {t('Request body')} {body.required && <small>{t('Required')}</small>}
                </h4>
                <Description>{body.description}</Description>
                {body.content.length > 0 && (
                  <ResponseBodyView items={body.content} schemas={schemas(body.content, t)} />
                )}
              </>
            )}
            {responses.length > 0 && <h4>{t('Expected responses')}</h4>}
            {responses.map((response) => (
              <div className="incomingResponse" key={response.status}>
                <div>
                  <code>{response.status}</code>
                  <Description>{response.description}</Description>
                </div>
                {response.headers.length > 0 && <SchemaFields t={t} items={response.headers} />}
                {response.content.length > 0 && (
                  <ResponseBodyView
                    items={response.content}
                    schemas={schemas(response.content, t)}
                    status={response.status}
                  />
                )}
              </div>
            ))}
          </div>
        </details>
      ))}
    </section>
  );
};
