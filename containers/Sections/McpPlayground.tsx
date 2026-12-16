'use client';

import { useState, useRef, useEffect } from 'react';
import { Play, Braces, Square } from 'lucide-react';
import { Choice, choices, indexed } from '@/ui/components/Choice';
import { TextField } from '@/ui/components/TextInput';
import { TextArea } from '@/ui/components/TextArea';
import { Button } from '@/ui/components/Button';
import { ResourceCode } from '@/ui/components/ResourceCode';
import { Copy } from '@/ui/components/Copy';
import { useText } from '@/ui/components/Language';
import { useOrigin } from '@/api/hooks/useOrigin';
import { canSend } from '@/lib/playground-policy';
import { isObject, str, type Node } from '@/lib/openapi/values';
import { mcpRequest, type McpAction } from '@/lib/openapi/mcp';
import { runMcpRequest, type McpServer } from '@/api/services/mcpSandbox';
import { PlaygroundPanel } from './PlaygroundPanel';

export const McpAddress = ({ url }: { url: string }) => {
  const origin = useOrigin();
  const address = origin && url.startsWith('/') ? origin + url : url;
  return (
    <div className="copyLine">
      <code dir="ltr">{address}</code>
      <Copy label="Copy server URL" value={address} disabled={!origin} />
    </div>
  );
};

const methodNames = {
  'tools/call': 'callTool',
  'resources/read': 'readResource',
  'prompts/get': 'getPrompt',
  'tools/list': 'listTools',
  'resources/list': 'listResources',
  'prompts/list': 'listPrompts',
} as const;

const parseArgs = (source: string): Node | undefined => {
  try {
    const value = JSON.parse(source);
    if (isObject(value)) return value;
  } catch {
    return undefined;
  }
};

interface Props {
  servers: McpServer[];
  protocol: string;
  actions: McpAction[];
}

export const McpPlayground = ({ servers, protocol, actions }: Props) => {
  const t = useText();
  const origin = useOrigin();
  const [serverIndex, setServerIndex] = useState(0);
  const [action, setAction] = useState(actions[0]);
  const [source, setSource] = useState(action.initial);
  const [reply, setReply] = useState<Awaited<ReturnType<typeof runMcpRequest>>>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [envelope, setEnvelope] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const server = servers[serverIndex];
  const variants = actions.filter((item) => item.method === action.method);
  const methods = [...new Set(actions.map((item) => item.method))];
  const args = parseArgs(source);
  const request = mcpRequest(action, args ?? {});
  const valid =
    !!args &&
    (action.method !== 'resources/read' || !!action.uri) &&
    action.fields.every((field) => !field.required || str(args[field.name]).trim());
  const live = !!server && canSend('POST');
  const enabled = live && valid && !busy;
  const clear = () => {
    setReply(undefined);
    setEnvelope(false);
    setError('');
  };
  const change = (next: McpAction) => {
    setAction(next);
    setSource(next.initial);
    clear();
  };
  const update = (name: string, value: string) => {
    const next = { ...args, [name]: value };
    if (!value) delete next[name];
    setSource(JSON.stringify(next));
    clear();
  };
  const run = async () => {
    if (!enabled || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    clear();
    try {
      const result = await runMcpRequest(
        server,
        protocol,
        request,
        AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
      );
      if (!controller.signal.aborted) setReply(result);
    } catch {
      if (!controller.signal.aborted)
        setError(t('Could not reach the MCP server. Check the URL and protocol version.'));
    } finally {
      active.current = null;
      setBusy(false);
    }
  };
  const raw = JSON.stringify(request, null, 2);
  const code =
    'const result = await client.' +
    methodNames[action.method] +
    '(' +
    (action.index === -1 ? '' : JSON.stringify(request.params, null, 2)) +
    ');\nconsole.log(result);';
  const problem = !args
    ? t('Enter a JSON object for the arguments.')
    : action.method === 'resources/read' && !action.uri
      ? t('This resource has no URI.')
      : '';
  const invalid = (
    <p className="feedback error" role="alert">
      {problem}
    </p>
  );
  const response = (
    <section className="panel mcpExchange" aria-label={t('Response')}>
      <div className="protocolBar">
        <strong>{t('Response')}</strong>
        <span role="status" className="protocolResult" data-error={reply?.failed}>
          {busy
            ? t('Running…')
            : reply &&
              t(
                reply.failed ? 'The server returned an error.' : 'Request completed in {time} ms.',
                { time: reply.elapsed }
              )}
        </span>
      </div>
      {reply?.uri && (
        <code className="rpcResultSource" dir="ltr">
          {reply.uri}
        </code>
      )}
      {reply ? (
        <ResourceCode
          label={
            <span className="mcpResultView">
              <Button variant="plain" aria-pressed={!envelope} onClick={() => setEnvelope(false)}>
                {t(reply.failed ? 'Error' : 'Result')}
              </Button>
              <Button variant="plain" aria-pressed={envelope} onClick={() => setEnvelope(true)}>
                JSON-RPC
              </Button>
            </span>
          }
          code={envelope ? reply.raw : reply.result}
          copyLabel={t(envelope ? 'Copy MCP response' : 'Copy MCP result')}
        />
      ) : (
        <div className="protocolEmpty">
          <Braces size={24} aria-hidden="true" />
          <p>{t(busy ? 'Running…' : 'Run a request to see the server response.')}</p>
        </div>
      )}
    </section>
  );
  const preview = problem ? (
    invalid
  ) : (
    <ResourceCode label="JSON-RPC" code={raw} copyLabel={t('Copy MCP request')} />
  );
  return (
    <PlaygroundPanel
      className="protocolSandbox"
      enabled={enabled}
      ready={!!origin}
      busy={busy}
      reset={() => change(action)}
      preview={preview}
      code={
        problem ? (
          invalid
        ) : (
          <ResourceCode
            label={t('TypeScript · Connected MCP client')}
            code={code}
            copyLabel={t('Copy MCP code')}
          />
        )
      }
      result={live ? response : null}
    >
      <form
        className="protocolInputs"
        onSubmit={(event) => {
          event.preventDefault();
          void run();
        }}
      >
        <div className="protocolBar">
          <strong>{t(live ? 'MCP playground' : 'MCP request')}</strong>
          <code className="rpcVersion">JSON-RPC 2.0</code>
        </div>
        {server &&
          (servers.length > 1 ? (
            <label>
              {t('Server')}
              <Choice
                label={t('Server')}
                value={serverIndex}
                options={indexed(servers, (s) => s.url)}
                disabled={busy}
                onChange={(index) => {
                  setServerIndex(index);
                  clear();
                }}
              />
            </label>
          ) : (
            <code className="rpcAddress" dir="ltr">
              {server.url.startsWith('/') ? origin + server.url : server.url}
            </code>
          ))}
        {!live && (
          <p className="protocolNote">
            {t(
              server
                ? 'Live requests are disabled on this site.'
                : 'Preview only. Copy the JSON-RPC request into your MCP client.'
            )}
          </p>
        )}
        {methods.length > 1 ? (
          <label>
            {t('MCP method')}
            <Choice
              label={t('MCP method')}
              options={choices(methods)}
              value={action.method}
              onChange={(value) => {
                const next = actions.find((item) => item.method === value);
                if (next) change(next);
              }}
              disabled={busy}
            />
          </label>
        ) : (
          <code className="rpcMethod" dir="ltr">
            {action.method}
          </code>
        )}
        {variants.length > 1 ? (
          <label>
            {t('Name')}
            <Choice
              label={t('Name')}
              value={variants.indexOf(action)}
              options={indexed(variants, (item) => item.name)}
              onChange={(index) => change(variants[index])}
              disabled={busy}
            />
          </label>
        ) : (
          action.name && (
            <div className="rpcIdentity">
              <span>{t(action.uri ? 'URI' : 'Name')}</span>
              <code dir="ltr">{action.uri || action.name}</code>
            </div>
          )
        )}
        {action.json ? (
          <div className="protocolEditor" dir="ltr">
            <div className="protocolBar">
              <span>{t('Arguments')} · JSON</span>
            </div>
            <TextArea>
              <TextArea.Input
                aria-label={t('Arguments')}
                value={source}
                rows={5}
                spellCheck={false}
                disabled={busy}
                onChange={(e) => {
                  setSource(e.target.value);
                  clear();
                }}
              />
            </TextArea>
          </div>
        ) : (
          action.fields.map((field) => (
            <label key={field.name}>
              <span>
                {t(field.label)}
                {field.required && <b aria-hidden="true">*</b>}
              </span>
              {field.choices.length ? (
                <Choice
                  label={t(field.label)}
                  options={[
                    ...(!field.required ? [{ value: '', label: t('Optional') }] : []),
                    ...choices(field.choices),
                  ]}
                  value={str(args?.[field.name])}
                  onChange={(value) => update(field.name, value)}
                  disabled={busy}
                />
              ) : (
                <TextField
                  aria-label={t(field.label)}
                  value={str(args?.[field.name])}
                  onChange={(value) => update(field.name, value)}
                  disabled={busy}
                  required={field.required}
                />
              )}
            </label>
          ))
        )}
        {problem && invalid}
        {live && (
          <div className="sendActions">
            {busy ? (
              <Button
                variant="plain"
                type="button"
                className="protocolButton"
                onClick={() => active.current?.abort()}
              >
                <Square size={14} />
                {t('Cancel request')}
              </Button>
            ) : (
              <Button variant="plain" type="submit" className="protocolButton" disabled={!enabled}>
                <Play size={14} fill="currentColor" />
                {t('Run request')}
              </Button>
            )}
            <Copy label="Copy JSON request" text="Copy JSON" value={raw} disabled={!valid} />
          </div>
        )}
        {error && <p role="alert">{error}</p>}
      </form>
      {!live && !problem && preview}
    </PlaygroundPanel>
  );
};
