'use client';
import { Choice, indexed } from '@/ui/components/Choice';

import { useText } from '@/ui/components/Language';
import { useState, type ReactNode } from 'react';
import { useReferenceRequest } from '@/api/hooks/useOperationRequest';
import { parameterJson } from '@/lib/parameter-json';
import { binary, multipart, multipartPreview } from '@/lib/body';
import type { Parameter, Media } from '@/Types/openapi.types';
import { CopyCommand, SchemaView } from './SchemaView';

export const EndpointCommand = () => {
  const { curl, error, secured } = useReferenceRequest();
  return <CopyCommand command={{ curl, error, secured }} label="Copy cURL for this endpoint" />;
};

interface ParametersProps {
  items: Parameter[];
  label: string;
  children: ReactNode;
  withCommand: boolean;
}

export const ParameterView = ({ items, label, children, withCommand }: ParametersProps) => {
  const t = useText();
  const { fields, curl, error, secured } = useReferenceRequest();
  const value = parameterJson(items, fields);
  return (
    <SchemaView
      label={label.toLowerCase()}
      value={value}
      json
      command={withCommand ? { curl, error, secured } : undefined}
      note={
        value === '{}'
          ? t('Enter values in the playground to populate this object.')
          : t('Current playground values. Empty parameters are omitted.')
      }
    >
      {children}
    </SchemaView>
  );
};

interface ContentProps {
  items: Media[];
  schemas: ReactNode[];
}

const MediaType = ({
  items,
  index,
  choose,
  label,
}: {
  items: Media[];
  index: number;
  choose: (index: number) => void;
  label: string;
}) => {
  const t = useText();
  return items.length === 1 ? (
    <code className="docMime">
      {items[0].mime}
      {items[0].schema.type === 'object' && <span> · object</span>}
    </code>
  ) : (
    <Choice
      label={t('{label} media type', { label })}
      value={index}
      variant="compact"
      onChange={choose}
      options={indexed(items, (item) => item.mime)}
    />
  );
};

const ExampleChoice = ({
  item,
  index,
  choose,
  label,
  edited = false,
}: {
  item: Media;
  index: number;
  choose: (index: number) => void;
  label: string;
  edited?: boolean;
}) => {
  const t = useText();
  if (!edited && item.examples.length < 2) return null;
  return (
    <div className="schemaOptions">
      <label>
        {t('Example')}
        <Choice
          label={t('{label} example', { label })}
          value={edited ? -1 : index}
          variant="compact"
          onChange={choose}
          options={[
            ...(edited ? [{ value: -1, disabled: true, label: t('Edited in playground') }] : []),
            ...(item.examples.length
              ? indexed(item.examples, (sample) => sample.name)
              : [{ value: 0, label: t('Restore original example') }]),
          ]}
        />
      </label>
    </div>
  );
};

export const RequestBodyView = ({
  schemas,
  required,
  children,
}: {
  schemas: ReactNode[];
  required: boolean;
  children: ReactNode;
}) => {
  const t = useText();
  const { media, content, example, body, parts, selectBody, curl, error, secured } =
    useReferenceRequest();
  const item = media?.[content];
  if (!media || !item) return null;
  const form = multipart(item);
  const sample = form
    ? multipartPreview(item, example, {})
    : (item.examples[example]?.value ?? item.example);
  const current = form ? multipartPreview(item, example, parts) : body;
  return (
    <section className="schemaSection">
      <div className="schemaHeading">
        <h2>
          {t('Request body')}
          {required && <small className="isRequired">{t('Required')}</small>}
        </h2>
        <MediaType items={media} index={content} choose={selectBody} label={t('Request')} />
      </div>
      {children}
      <SchemaView
        label={t('request')}
        json={item.mime.includes('json')}
        command={{ curl, error, secured }}
        value={binary(item) ? '' : current}
        options={
          <ExampleChoice
            item={item}
            index={example}
            label={t('Payload')}
            edited={current !== sample}
            choose={(i) => selectBody(content, i)}
          />
        }
        note={
          binary(item)
            ? t('Choose a file in the playground. File contents are never included in the preview.')
            : form
              ? t('Multipart fields shown as JSON. File inputs use placeholders.')
              : !current
                ? t('The request body is empty. Add a payload in the playground.')
                : undefined
        }
      >
        {schemas[content]}
      </SchemaView>
    </section>
  );
};

export const ResponseBodyView = ({
  items,
  schemas,
  status,
}: ContentProps & { status?: string }) => {
  const t = useText();
  const [content, setContent] = useState(0);
  const [example, setExample] = useState(0);
  const item = items[content];
  const label = status ? t('{status} response', { status }) : t('Request body');
  const value = item.examples[example]?.value ?? item.example;
  return (
    <>
      {items.length > 1 && (
        <div className="schemaMedia">
          <MediaType
            items={items}
            index={content}
            label={label}
            choose={(i) => {
              setContent(i);
              setExample(0);
            }}
          />
        </div>
      )}
      <SchemaView
        label={label}
        json={item.mime.includes('json')}
        value={binary(item) ? '' : value}
        options={<ExampleChoice item={item} index={example} choose={setExample} label={label} />}
        note={
          binary(item)
            ? t(status ? 'The response contains a binary file.' : 'Binary file')
            : item.generated
              ? t(
                  status
                    ? 'Example generated from the response schema.'
                    : 'Example generated from the request schema.'
                )
              : value && item.examples.length < 2
                ? t('Example from the OpenAPI document.')
                : undefined
        }
      >
        {schemas[content]}
      </SchemaView>
    </>
  );
};
