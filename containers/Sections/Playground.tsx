'use client';
import { Choice, choices, indexed } from '@/ui/components/Choice';
import { useText } from '@/ui/components/Language';
import Tabs from '@/ui/components/Tab';
import { Button } from '@/ui/components/Button';

import { useState, useEffect, useRef } from 'react';
import {
  CodeXml,
  ScanEye,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Square,
  SquareTerminal,
  CornerDownLeft,
} from 'lucide-react';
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
  const [tab, setTab] = useState('Playground');
  const editing = tab === 'Playground';
  const enabled = canSend(op.method);
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const sandbox = useSandbox(op);
  const server = op.servers[draft.server];
  const reset = () => {
    sandbox.reset();
    resetDraft();
    setResetCount((count) => count + 1);
    setTab('Playground');
  };
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key === 'Enter' &&
        editing &&
        enabled &&
        (!document.querySelector('dialog[open]') || dialog.current?.open) &&
        (form.current?.contains(event.target as Node) ||
          document.querySelectorAll('.request').length === 1)
      ) {
        event.preventDefault();
        form.current?.requestSubmit();
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, [editing, enabled]);

  const panels = (
    <div className="playground" inert={!origin}>
      <section className="request panel" aria-label={t('Request')}>
        <Tabs variant="panel" value={tab} onValueChange={setTab}>
          <div className="playTabs">
            <Tabs.List aria-label={t('Request views')}>
              <Tabs.Trigger value="Playground">
                <SquareTerminal size={16} />
                {t('Playground')}
              </Tabs.Trigger>
              <Tabs.Trigger value="Preview">
                <ScanEye size={16} />
                {t('Preview')}
              </Tabs.Trigger>
              <Tabs.Trigger value="Code">
                <CodeXml size={17} />
                {t('Code')}
              </Tabs.Trigger>
            </Tabs.List>
            <Button
              variant="plain"
              type="button"
              className="control"
              title={t('Reset request')}
              aria-label={t('Reset request')}
              onClick={reset}
            >
              <RotateCcw size={15} />
            </Button>
            <Button
              variant="plain"
              type="button"
              className="control"
              title={expanded ? t('Minimize') : t('Expand playground')}
              aria-label={expanded ? t('Minimize') : t('Expand playground')}
              onClick={() => {
                if (expanded) dialog.current?.close();
                else {
                  setExpanded(true);
                  dialog.current?.showModal();
                }
              }}
            >
              {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </Button>
          </div>
          <Tabs.Content value="Playground">
            <form
              ref={form}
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
              {expanded && (
                <div className="expandedPath">
                  {op.method} {op.path}
                </div>
              )}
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
                    error ||
                    (secured ? t('Copy cURL with authentication placeholders') : t('Copy cURL'))
                  }
                />
              </div>
              {secured && (
                <p className="curlHint">{t('Copied cURL uses credential placeholders.')}</p>
              )}
            </form>
          </Tabs.Content>
          <Tabs.Content value="Preview">
            {request && curl ? (
              <RequestPreview request={request} curl={curl} secured={secured} />
            ) : (
              <p className="feedback error" role="alert">
                {error}
              </p>
            )}
          </Tabs.Content>
          <Tabs.Content value="Code">
            <RequestCode />
          </Tabs.Content>
        </Tabs>
      </section>
      <ResponsePanel
        key={sandbox.result ? 'live' : 'example' + resetCount}
        op={op}
        busy={sandbox.busy}
        error={sandbox.error}
        result={sandbox.result}
        history={sandbox.history}
      />
    </div>
  );
  return (
    <>
      {!expanded && panels}
      <dialog
        aria-label={t('Expanded playground')}
        ref={dialog}
        className="expanded"
        onClose={() => setExpanded(false)}
      >
        {expanded && panels}
      </dialog>
    </>
  );
};
