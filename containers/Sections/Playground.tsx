'use client';
import { Choice, choices, indexed } from '@/ui/components/Choice';
import { useText } from '@/ui/components/Language';
import { PlaygroundPanel } from './PlaygroundPanel';
import { Button } from '@/ui/components/Button';

import { useState } from 'react';
import { Play, Square, CornerDownLeft } from 'lucide-react';
import { canSend } from '@/lib/playground-policy';
import { useOperationRequest } from '@/api/hooks/useOperationRequest';
import { useSandbox } from '@/api/hooks/useSandbox';
import { RequestFields } from '@/containers/Forms/RequestFields';
import { Copy } from '@/ui/components/Copy';
import { RequestCode } from './RequestCode';
import { RequestPreview } from './RequestPreview';
import { ResponsePanel } from './Response';

export const Playground = () => {
  const t = useText();
  const {
    op,
    origin,
    draft,
    request,
    curl,
    error,
    secured,
    shared,
    overrides,
    update,
    resetDraft,
    address,
    selectBody,
  } = useOperationRequest();
  const [resetCount, setResetCount] = useState(0);
  const enabled = canSend(op.method);
  const sandbox = useSandbox(op);
  const server = op.servers[draft.server];
  const reset = () => {
    sandbox.reset();
    resetDraft();
    setResetCount((count) => count + 1);
  };
  return (
    <PlaygroundPanel
      ready={!!origin}
      enabled={enabled}
      reset={reset}
      preview={
        request && curl ? (
          <RequestPreview request={request} curl={curl} secured={secured} />
        ) : (
          <p className="feedback error" role="alert">
            {error}
          </p>
        )
      }
      code={<RequestCode />}
      result={
        <ResponsePanel
          key={sandbox.result ? 'live' : 'example' + resetCount}
          op={op}
          busy={sandbox.busy}
          error={sandbox.error}
          result={sandbox.result}
          history={sandbox.history}
        />
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (enabled) void sandbox.run(draft);
        }}
      >
        <div className="server">
          <span className="serverDot" />
          {op.servers.length > 1 ? (
            <Choice
              label={t('Server')}
              value={draft.server}
              variant="inline"
              onChange={(server) => {
                sandbox.reset();
                update({ server, secrets: {}, variables: {}, files: {} });
              }}
              options={indexed(op.servers, (item) => item.name)}
            />
          ) : (
            <strong>{server.name}</strong>
          )}
          <code title={address}>{address === server.name ? '' : address}</code>
        </div>
        {server.variables.some((item) => item.choices.length > 1) && (
          <fieldset>
            <legend>{t('Server variables')}</legend>
            {server.variables
              .filter((item) => item.choices.length > 1)
              .map((item) => (
                <label key={item.name}>
                  {item.name}
                  <Choice
                    label={item.name}
                    value={draft.variables[item.name] ?? item.value}
                    onChange={(value) => {
                      sandbox.reset();
                      update({
                        variables: { ...draft.variables, [item.name]: value },
                        secrets: {},
                        files: {},
                      });
                    }}
                    options={choices(item.choices)}
                  />
                </label>
              ))}
          </fieldset>
        )}
        <div className="expandedPath">
          {op.method} {op.path}
        </div>
        <RequestFields
          key={resetCount}
          shared={shared}
          overrides={overrides}
          selectBody={selectBody}
          op={op}
          draft={draft}
          update={update}
        />
        <div className="sendActions">
          {!enabled ? (
            <span className="previewOnly">
              {op.method === 'TRACE'
                ? t('TRACE is unavailable in the browser.')
                : t('Preview only. Sending is disabled for this endpoint.')}
            </span>
          ) : sandbox.busy ? (
            <Button
              variant="secondary"
              className="send cancel"
              key="cancel"
              type="button"
              onClick={sandbox.cancel}
            >
              <Square size={14} />
              {t('Cancel request')}
            </Button>
          ) : (
            <Button variant="primary" type="submit" className="send" key="send">
              <Play size={14} fill="currentColor" />
              {t('Send request')}
              <kbd aria-hidden="true">
                {origin && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'}{' '}
                <CornerDownLeft size={12} />
              </kbd>
            </Button>
          )}
          <Copy
            label="Copy cURL"
            text="Copy cURL"
            value={curl}
            disabled={!curl}
            hint={
              error || (secured ? t('Copy cURL with authentication placeholders') : t('Copy cURL'))
            }
          />
        </div>
        {secured && <p className="curlHint">{t('Copied cURL uses credential placeholders.')}</p>}
      </form>
    </PlaygroundPanel>
  );
};
