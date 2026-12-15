'use client';
import { Choice, choices, indexed } from '@/ui/components/Choice';
import { useText } from '@/ui/components/Language';
import { useState } from 'react';
import { Check, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuthorization } from '@/api/hooks/useAuthorization';
import { credentialKey, destination, scopeFor, type AuthTarget } from '@/lib/authorization';
import { serverUrl } from '@/lib/request';
import { Button } from '@/ui/components/Button';
import { Modal, useModal } from '@/ui/components/Modal';
import { SecretInput } from '@/ui/components/SecretInput';

interface AuthProps {
  targets: AuthTarget[];
}

const CredentialsForm = ({ targets }: AuthProps) => {
  const t = useText();
  const { setOpen } = useModal();
  const { vault, replace } = useAuthorization();
  const [editing, setEditing] = useState(() => new Map(vault));
  const [index, setIndex] = useState(0);
  const [variables, setVariables] = useState<Record<string, string>>({});
  const { server, schemes } = targets[index];
  const scope = scopeFor(serverUrl(server, { variables }), location.origin);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        replace(editing);
        setOpen(false);
      }}
    >
      <div className="authHeader">
        <KeyRound size={19} />
        <Modal.Title>{t('Authorize requests')}</Modal.Title>
        <Modal.Close aria-label={t('Close authorization')} />
      </div>
      <div className="authBody">
        <p>
          {t(
            'Use test credentials for matching endpoints on the selected server. Refreshing this tab clears saved keys.'
          )}
        </p>
        {targets.length > 1 && (
          <label>
            {t('Server')}
            <Choice
              label={t('Server')}
              value={index}
              onChange={(next) => {
                setIndex(next);
                setVariables({});
              }}
              options={indexed(targets, ({ server }) => server.name + ' · ' + server.url)}
            />
          </label>
        )}
        {server.variables
          .filter((v) => v.choices.length > 1)
          .map((variable) => (
            <label key={variable.name}>
              {variable.name}
              <Choice
                label={variable.name}
                value={variables[variable.name] ?? variable.value}
                onChange={(value) => setVariables({ ...variables, [variable.name]: value })}
                options={choices(variable.choices)}
              />
            </label>
          ))}
        <code className="authScope">{scope || t('Select a valid HTTP or HTTPS server.')}</code>
        {scope &&
          schemes.map((item, index) => {
            const key = credentialKey(scope, item);
            const inputId = 'credential-' + index;
            return (
              <div className="authField" key={key}>
                <label htmlFor={inputId}>
                  {item.id}
                  <code>{destination(item)}</code>
                </label>
                <SecretInput
                  scheme={item}
                  id={inputId}
                  value={editing.get(key) ?? ''}
                  onChange={(value) => {
                    const next = new Map(editing);
                    if (value) next.set(key, value);
                    else next.delete(key);
                    setEditing(next);
                  }}
                />
                {item.location === 'query' && (
                  <small>
                    {t('Query keys appear in the request URL and may be logged by the API.')}
                  </small>
                )}
                {item.description && <small>{item.description}</small>}
              </div>
            );
          })}
        <p className="authPrivacy">
          <ShieldCheck size={17} />
          {t('Generated code uses placeholders for credentials.')}
        </p>
      </div>
      <div className="authFooter">
        <Button
          variant="plain"
          type="button"
          disabled={!vault.size && !editing.size}
          onClick={() => {
            replace(new Map());
            setOpen(false);
          }}
        >
          {t('Clear all keys')}
        </Button>
        <Modal.Close variant="ghost">{t('Cancel')}</Modal.Close>
        <Button variant="primary" type="submit" disabled={!scope}>
          <Check size={15} />
          {t('Apply')}
        </Button>
      </div>
    </form>
  );
};

export const Authorize = ({ targets }: AuthProps) => {
  const t = useText();
  const { vault } = useAuthorization();
  return (
    <Modal>
      <Modal.Trigger
        className="authorize"
        aria-label={t('Authorize')}
        title={t('Authorize requests')}
      >
        <KeyRound size={15} />
        <span>{t('Authorize')}</span>
        {vault.size > 0 && <i title={`${vault.size} saved`}>{vault.size}</i>}
      </Modal.Trigger>
      <Modal.Content className="authDialog">
        <CredentialsForm targets={targets} />
      </Modal.Content>
    </Modal>
  );
};
