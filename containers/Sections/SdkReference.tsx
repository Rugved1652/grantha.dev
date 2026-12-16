import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowUpRight, PackageOpen } from 'lucide-react';
import type { Sdk, ResourceDetail } from '@/Types/resources.types';
import type { Operation } from '@/Types/openapi.types';
import type { Translate } from '@/lib/languages';
import { pointer, atPointer, pointerKeys } from '@/lib/openapi/explorer';
import { operationLocation } from '@/lib/openapi/previews';
import { object, type Node } from '@/lib/openapi/values';
import { OperationRequest } from '@/api/hooks/useOperationRequest';
import { DocsLink } from '@/ui/components/DocsLink';
import { ResourceCode } from '@/ui/components/ResourceCode';
import { Description } from '@/ui/components/Description';
import { Method } from '@/ui/components/Method';
import { Playground } from './Playground';

interface Props {
  heading: ReactNode;
  detail?: ResourceDetail;
  entries: ResourceDetail[];
  sdks: Sdk[];
  operations: Operation[];
  document: Node;
  t: Translate;
}

const install = (sdk: Sdk, t: Translate) => (
  <>
    {sdk.install && (
      <ResourceCode
        label={t('Installation')}
        copyLabel={t('Copy installation command for {name}', { name: sdk.name })}
        code={sdk.install}
      />
    )}
    {sdk.usage && (
      <ResourceCode
        label={sdk.language || t('Usage')}
        copyLabel={t('Copy usage for {name}', { name: sdk.name })}
        code={sdk.usage}
      />
    )}
  </>
);

const samplesPointer = (document: Node, op: Operation) => {
  const location = operationLocation(document, ['paths', op.path], op.method);
  const id = location.source ?? location.id;
  const item = object(atPointer(document, pointerKeys(id)));
  return id + (item['x-codeSamples'] ? '/x-codeSamples' : '/x-code-samples');
};

export const SdkReference = ({
  heading,
  detail,
  entries,
  sdks,
  operations,
  document,
  t,
}: Props) => {
  const selected = detail ?? entries[0];
  const sdk = selected.section === 'clients' ? sdks[selected.index] : undefined;
  const op =
    selected.section === 'samples'
      ? operations[selected.index]
      : operations.find((item) => item.id === sdk?.operationId);
  const clients = entries.filter((item) => item.section === 'clients');
  const examples = entries.filter((item) => item.section === 'samples');
  const source = sdk ? pointer('x-sdks', sdk.sourceKey) : op && samplesPointer(document, op);
  return (
    <>
      <article className="manual protocolManual">
        {heading}
        {sdk && (
          <>
            <div className="resourceTitle sdkTitle" id={!op ? 'sdk-' + selected.index : undefined}>
              <PackageOpen size={18} aria-hidden="true" />
              {!detail && (
                <h2>
                  <Link href={selected.url}>
                    {sdk.name}
                    <ArrowUpRight size={14} />
                  </Link>
                </h2>
              )}
              {sdk.language && <span>{sdk.language}</span>}
              {sdk.packageName && sdk.packageName !== sdk.name && <code>{sdk.packageName}</code>}
              {sdk.version && <span>{sdk.version}</span>}
            </div>
            <Description>{sdk.description}</Description>
          </>
        )}
        {!sdk && op && (
          <div className="sampleIntro">
            <Description>{op.description}</Description>
          </div>
        )}
        {op && (
          <Link className="endpoint sdkEndpoint" href={op.url}>
            <Method method={op.method} />
            <code dir="ltr">{op.path}</code>
            <ArrowUpRight size={15} />
          </Link>
        )}
        <div className="operationDocs">
          {source && (
            <DocsLink
              link={{ url: '/specification' + source, description: t('View in OpenAPI') }}
            />
          )}
          {sdk?.docs && <DocsLink link={{ url: sdk.docs, description: t('SDK documentation') }} />}
          {sdk?.repository && (
            <DocsLink link={{ url: sdk.repository, description: t('Repository') }} />
          )}
          {op && (
            <a className="jump" href="#playground">
              {t('Try this endpoint')}
              <ArrowDown size={14} />
            </a>
          )}
        </div>
        {op && (
          <p className="resourceNote">
            {t(
              'The playground sends the HTTP request with your inputs. Code examples stay unchanged.'
            )}
          </p>
        )}
        {sdk && op && <div id={'sdk-' + selected.index}>{install(sdk, t)}</div>}
        {!sdk &&
          op &&
          op.samples.map((sample, index) =>
            sample.link ? (
              <DocsLink key={index} link={{ url: sample.link, description: sample.label }} />
            ) : (
              <ResourceCode
                key={index}
                label={sample.label}
                copyLabel={t('Copy {language} example for {name}', {
                  language: sample.label,
                  name: op.title,
                })}
                code={sample.source}
              />
            )
          )}
        {!detail && clients.length > 1 && (
          <section className="sdkDirectory">
            <h2>{t('Clients')}</h2>
            {clients.map((item) => (
              <Link
                href={item.url}
                key={item.url}
                id={item === selected ? undefined : 'sdk-' + item.index}
              >
                <Method method={item.badge} />
                {item.title}
                <ArrowUpRight size={15} />
              </Link>
            ))}
          </section>
        )}
        {!detail && !!examples.length && (
          <section className="sdkDirectory">
            <h2 className="sectionName">
              {t('Endpoint examples')}
              <span>{examples.length}</span>
            </h2>
            {examples.map((item) => {
              const endpoint = operations[item.index];
              return (
                <div key={item.url} id={'sample-' + endpoint.slug}>
                  <Link href={item.url}>
                    <Method method={endpoint.method} />
                    <code dir="ltr">{endpoint.path}</code>
                    <ArrowUpRight size={15} />
                  </Link>
                </div>
              );
            })}
          </section>
        )}
      </article>
      {op ? (
        <OperationRequest key={selected.url} op={op}>
          <div id="playground">
            <Playground />
          </div>
        </OperationRequest>
      ) : sdk && (sdk.install || sdk.usage) ? (
        <div id="playground" className="sdkSetup">
          {install(sdk, t)}
        </div>
      ) : null}
    </>
  );
};
