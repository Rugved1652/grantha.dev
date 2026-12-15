import type { Media } from '@/Types/openapi.types';
import type { Translate } from '@/lib/languages';
import { Description } from '@/ui/components/Description';
import { DocsLink } from '@/ui/components/DocsLink';
import { SchemaFields, FieldValues } from './SchemaFields';

export const schemas = (items: Media[], t: Translate) =>
  items.map(({ mime, schema, externalExamples }) => {
    const links =
      externalExamples?.length || schema.docs ? (
        <div className="schemaDocLinks">
          {externalExamples?.map((item, index) => (
            <DocsLink key={index} link={item} />
          ))}
          <DocsLink link={schema.docs} />
        </div>
      ) : null;
    if (schema.fields.length)
      return (
        <div key={mime}>
          {links}
          {(schema.type.endsWith('[]') || schema.description) && (
            <div className="schemaIntro">
              {schema.type.endsWith('[]') && <strong>{t('Fields of each array item')}</strong>}
              <Description>{schema.description}</Description>
            </div>
          )}
          <SchemaFields t={t} items={schema.fields} />
        </div>
      );
    if (schema.type === 'any')
      return externalExamples?.length ? <div key={mime}>{links}</div> : null;
    if (schema.type || schema.description)
      return (
        <div key={mime} className="schemaField schemaScalar">
          <code>
            {schema.type}
            {schema.format ? ' · ' + schema.format : ''}
          </code>
          <Description>{schema.description}</Description>
          <FieldValues t={t} item={schema} />
          {externalExamples?.map((item, index) => (
            <DocsLink key={index} link={item} />
          ))}
        </div>
      );
    return null;
  });
