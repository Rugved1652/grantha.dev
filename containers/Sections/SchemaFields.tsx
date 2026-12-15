import type { Translate } from '@/lib/languages';
import { ChevronRight } from 'lucide-react';
import type { SchemaField } from '@/Types/openapi.types';
import { DocsLink } from '@/ui/components/DocsLink';
import { Copy } from '@/ui/components/Copy';
import { Description } from '@/ui/components/Description';

const Value = ({ value, name, t }: { value: string; name: string; t: Translate }) => (
  <Copy
    label={t('Copy {name} value {value}', { name, value })}
    text={value || '""'}
    value={value}
    keepText
  />
);

export const FieldValues = ({ item, t }: { item: SchemaField; t: Translate }) => {
  const { choices, defaultValue, exampleValue, minimum, maximum } = item;
  return (
    <>
      {item.deprecated && <span className="notice">{t('Deprecated')}</span>}
      <DocsLink link={item.docs} />
      {choices.length > 0 && (
        <div className="schemaValues">
          <span>{t('Allowed')}</span>
          {choices.map((choice, index) => (
            <Value t={t} key={index} value={choice} name={item.name} />
          ))}
        </div>
      )}
      {(defaultValue !== undefined || minimum !== undefined || maximum !== undefined) && (
        <div className="schemaValues">
          {defaultValue !== undefined && (
            <>
              <span>{t('Default')}</span>
              <Value t={t} value={defaultValue} name={item.name} />
            </>
          )}
          {minimum !== undefined && (
            <span>
              {t('Min')} <code>{minimum}</code>
            </span>
          )}
          {maximum !== undefined && (
            <span>
              {t('Max')} <code>{maximum}</code>
            </span>
          )}
        </div>
      )}
      {(item.constraints?.length ?? 0) > 0 && (
        <div className="schemaValues">
          {item.constraints?.map(({ key, value }) => (
            <span key={key}>
              {key} <code>{value}</code>
            </span>
          ))}
        </div>
      )}
      {exampleValue !== undefined &&
        exampleValue !== defaultValue &&
        !choices.includes(exampleValue) && (
          <div className="schemaValues">
            <span>{t('Example')}</span>
            <Value t={t} value={exampleValue} name={item.name} />
          </div>
        )}
    </>
  );
};

export const SchemaFields = ({
  items,
  prefix = '',
  t,
}: {
  items: SchemaField[];
  prefix?: string;
  t: Translate;
}) => (
  <div className="schemaFields">
    {items.map((item) => {
      const path = prefix + item.name;
      return (
        <div className="schemaField" key={path}>
          <div className="fieldSignature">
            <div className="fieldIdentity">
              <Copy
                label={t('Copy field {path}', { path })}
                text={item.name}
                value={item.name}
                keepText
              />
              <code>
                {item.type}
                {item.format ? ' · ' + item.format : ''}
              </code>
            </div>
            <span className={item.required ? 'isRequired' : 'isOptional'}>
              {t(item.required ? 'Required' : 'Optional')}
            </span>
          </div>
          <Description>{item.description}</Description>
          <FieldValues t={t} item={item} />
          {item.fields.length > 0 && (
            <details className="childFields">
              <summary>
                <ChevronRight size={14} />
                <span>{t('Properties')}</span>
                <span>{item.fields.length}</span>
              </summary>
              <SchemaFields t={t} items={item.fields} prefix={path + '.'} />
            </details>
          )}
        </div>
      );
    })}
  </div>
);
