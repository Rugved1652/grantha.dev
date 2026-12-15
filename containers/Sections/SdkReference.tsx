import Link from 'next/link';
import { ArrowUpRight, PackageOpen } from 'lucide-react';
import type { Sdk } from '@/Types/resources.types';
import type { Operation } from '@/Types/openapi.types';
import type { Translate } from '@/lib/languages';
import { DocsLink } from '@/ui/components/DocsLink';
import { ResourceCode } from '@/ui/components/ResourceCode';
import { Description } from '@/ui/components/Description';
import { Method } from '@/ui/components/Method';

export const SdkReference = ({
  sdks,
  operations,
  t,
}: {
  sdks: Sdk[];
  operations: Operation[];
  t: Translate;
}) => {
  const samples = operations.filter((item) => item.samples.length > 0);
  return (
    <>
      {sdks.map((sdk, index) => (
        <section key={index} className="resourceCard" id={'sdk-' + index}>
          <div className="resourceTitle">
            <PackageOpen size={19} aria-hidden="true" />
            <h2>{sdk.name}</h2>
            {sdk.language && sdk.language !== sdk.name && <span>{sdk.language}</span>}
            {sdk.version && <span>{sdk.version}</span>}
          </div>
          {sdk.packageName && sdk.packageName !== sdk.name && (
            <code className="packageName">{sdk.packageName}</code>
          )}
          <Description>{sdk.description}</Description>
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
          {(sdk.docs || sdk.repository) && (
            <div className="docLinks">
              {sdk.docs && (
                <DocsLink link={{ url: sdk.docs, description: t('SDK documentation') }} />
              )}
              {sdk.repository && (
                <DocsLink link={{ url: sdk.repository, description: t('Repository') }} />
              )}
            </div>
          )}
        </section>
      ))}
      {samples.length > 0 && (
        <section>
          <h2 className="sectionName">
            {t('Endpoint examples')} <span>{samples.length}</span>
          </h2>
          {samples.map((op) => (
            <article key={op.id} className="resourceCard" id={'sample-' + op.slug}>
              <h3>
                <Link className="examplePath" href={op.url}>
                  <Method method={op.method} />
                  <code>{op.path}</code>
                  <ArrowUpRight size={15} />
                </Link>
              </h3>
              <p>{op.title}</p>
              {op.samples.map((sample, index) =>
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
            </article>
          ))}
        </section>
      )}
    </>
  );
};
