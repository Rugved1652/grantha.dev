import { Choice, choices, indexed } from '@/ui/components/Choice';
import { useText } from '@/ui/components/Language';
import { TextField } from '@/ui/components/TextInput';
import { Button } from '@/ui/components/Button';
import { supportedCredential } from '@/lib/authorization';
import { useId } from 'react';
import { SecretInput } from '@/ui/components/SecretInput';
import { binary, multipart } from '@/lib/body';
import { PayloadEditor } from './PayloadEditor';
import { Upload } from './Upload';
import { LockKeyhole } from 'lucide-react';
import type { Operation, Parameter } from '@/Types/openapi.types';
import type { Draft } from '@/Types/sandbox.types';
import { parameterGroups } from '@/lib/reference';
import { canSend } from '@/lib/playground-policy';
import { keyFor } from '@/lib/request';

interface FieldsProps {
  op: Operation;
  shared: Record<string, string>;
  overrides: Draft['secrets'];
  draft: Draft;
  selectBody: (content: number, example?: number) => void;
  update: (changes: Partial<Draft>) => void;
}

const Input = ({
  param,
  value,
  change,
}: {
  param: Parameter;
  value: string;
  change: (value: string) => void;
}) => {
  const t = useText();
  const options = param.choices.length
    ? param.choices
    : param.type === 'boolean'
      ? ['true', 'false']
      : [];
  const number = ['integer', 'number'].includes(param.type);
  return (
    <label>
      <span>
        {param.name}
        {param.required && <b aria-hidden>*</b>}
      </span>
      {options.length ? (
        <Choice
          label={param.name}
          value={value}
          aria-required={param.required}
          onChange={change}
          options={[
            {
              value: '',
              disabled: param.required,
              label: param.required ? t('Select value') : t('All'),
            },
            ...choices(options),
          ]}
        />
      ) : (
        <TextField
          type={number ? 'number' : 'text'}
          min={param.minimum}
          max={param.maximum}
          step={param.type === 'integer' ? 1 : 'any'}
          value={value}
          required={param.required}
          onChange={change}
          placeholder={param.required ? t('Required') : t('Optional')}
        />
      )}
    </label>
  );
};

export const RequestFields = ({
  op,
  draft,
  update,
  shared,
  overrides,
  selectBody,
}: FieldsProps) => {
  const t = useText();
  const id = useId();
  const enabled = canSend(op.method);
  const auth = enabled ? (op.auth[draft.auth] ?? []) : [];
  const body = op.body;
  const content = body?.content[draft.content];
  return (
    <>
      {op.auth.length > 0 && (enabled || op.auth.length > 1) && (
        <fieldset>
          <legend>
            <LockKeyhole size={13} />
            {t('Authentication')}
          </legend>
          {op.auth.length > 1 && (
            <label>
              {t('Scheme')}
              <Choice
                label={t('Authentication scheme')}
                value={draft.auth}
                onChange={(auth) => update({ auth, selectedAuth: true, secrets: {} })}
                options={indexed(
                  op.auth,
                  (group) => group.map((s) => s.id).join(' + ') || t('None')
                )}
              />
            </label>
          )}
          {auth.map((item, index) =>
            !supportedCredential(item) ? (
              <p key={item.id} className="empty">
                {t('The browser playground cannot send credentials for {scheme}.', {
                  scheme: item.id,
                })}
              </p>
            ) : (
              <div key={item.id} className="authControl">
                <label htmlFor={id + index}>
                  {item.id}
                  <b aria-hidden>*</b>
                </label>
                <SecretInput
                  id={id + index}
                  scheme={item}
                  required
                  value={draft.secrets[item.id] ?? ''}
                  onChange={(value) =>
                    update({
                      secrets: { ...overrides, [item.id]: value },
                      auth: draft.auth,
                      selectedAuth: true,
                    })
                  }
                />
              </div>
            )
          )}
          {auth.some((item) => shared[item.id]) &&
            (Object.keys(overrides).length ? (
              <Button
                variant="plain"
                type="button"
                className="sharedAuth"
                onClick={() => update({ secrets: {} })}
              >
                {t('Use saved credentials')}
              </Button>
            ) : (
              <span className="sharedAuth">{t('Using saved credentials')}</span>
            ))}
        </fieldset>
      )}
      {parameterGroups(op.parameters).map(({ key, label, items }) => (
        <fieldset key={key}>
          <legend>{t(label)}</legend>
          {items.map((param) => (
            <Input
              key={param.name}
              param={param}
              value={draft.fields[keyFor(param)] ?? ''}
              change={(value) => update({ fields: { ...draft.fields, [keyFor(param)]: value } })}
            />
          ))}
        </fieldset>
      ))}
      {body && content && (
        <fieldset>
          <legend className="payloadTitle">
            {t('Request body')}
            {body.content.length === 1 && <span className="mime">{content.mime}</span>}
          </legend>
          {body.content.length > 1 && (
            <Choice
              label={t('Content type')}
              value={draft.content}
              onChange={(index) => selectBody(index)}
              options={indexed(body.content, (media) => media.mime)}
            />
          )}
          {content.examples.length > 1 && (
            <Choice
              label={t('Request example')}
              value={draft.example}
              onChange={(index) => selectBody(draft.content, index)}
              options={indexed(content.examples, (example) => example.name)}
            />
          )}
          {binary(content) || multipart(content) ? (
            <Upload content={content} required={body.required} draft={draft} update={update} />
          ) : (
            <PayloadEditor
              key={draft.content + ':' + draft.example}
              value={draft.body}
              mime={content.mime}
              required={body.required}
              example={content.examples[draft.example]?.value ?? content.example}
              change={(body) => update({ body })}
            />
          )}
        </fieldset>
      )}
      {!body && !op.parameters.length && !auth.length && (
        <p className="empty">{t('This request has no parameters.')}</p>
      )}
    </>
  );
};
