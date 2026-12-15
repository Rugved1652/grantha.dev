'use client';

import { useState, useRef, useEffect } from 'react';
import { Play, Braces } from 'lucide-react';
import { Choice, choices } from '@/ui/components/Choice';
import { TextField } from '@/ui/components/TextInput';
import { Button } from '@/ui/components/Button';
import { ResourceCode } from '@/ui/components/ResourceCode';
import { Copy } from '@/ui/components/Copy';
import { useText } from '@/ui/components/Language';
import { useOrigin } from '@/api/hooks/useOrigin';
import { canSend } from '@/lib/playground-policy';
import { demoMethods, demoRequest, runMcpDemo } from '@/api/services/mcpSandbox';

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

export const McpPlayground = ({ url }: { url: string }) => {
  const t = useText();
  const [method, setMethod] = useState<(typeof demoMethods)[number]>('tools/call');
  const [userId, setUserId] = useState('usr_01HQ8X');
  const [reply, setReply] = useState<Awaited<ReturnType<typeof runMcpDemo>>>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [envelope, setEnvelope] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const request = demoRequest(method, userId);
  const needsId = method === 'tools/call' || method === 'prompts/get';
  const clear = () => {
    setReply(undefined);
    setEnvelope(false);
    setError('');
  };
  const run = async () => {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    clear();
    try {
      const result = await runMcpDemo(
        url,
        request,
        AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
      );
      if (!controller.signal.aborted) setReply(result);
    } catch {
      if (!controller.signal.aborted) setError(t('Could not reach the MCP sandbox. Try again.'));
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  };
  const live = canSend('POST');
  return (
    <section className="resourceCard mcpSandbox" aria-label={t('MCP playground')}>
      <div className="resourceTitle">
        <Braces size={18} />
        <h2>{t('MCP playground')}</h2>
      </div>
      <p className="resourceNote">
        {t(
          live
            ? 'Choose a method to send a JSON-RPC request to the local example server.'
            : 'Live requests are disabled on this site.'
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
        className="mcpActions"
      >
        <label>
          {t('MCP method')}
          <Choice
            label={t('MCP method')}
            options={choices(demoMethods)}
            value={method}
            onChange={(value) => {
              const next = demoMethods.find((item) => item === value);
              if (next) {
                setMethod(next);
                clear();
              }
            }}
            disabled={busy}
          />
        </label>
        {needsId && (
          <label>
            {t('User ID')}
            <TextField
              aria-label={t('User ID')}
              value={userId}
              onChange={(value) => {
                setUserId(value);
                clear();
              }}
              disabled={busy}
              required
            />
          </label>
        )}
        <Button
          variant="plain"
          className="protocolButton"
          type="submit"
          disabled={busy || !live || (needsId && !userId.trim())}
        >
          <Play size={14} />
          {t(busy ? 'Running…' : 'Run request')}
        </Button>
      </form>
      <div className="mcpExchange">
        <ResourceCode
          label={t('Request')}
          copyLabel={t('Copy MCP request')}
          code={JSON.stringify(request, null, 2)}
        />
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
            <Braces size={24} />
            <p>{t('Run a request to see the server response.')}</p>
          </div>
        )}
      </div>
      <div role="status" className="protocolResult">
        {reply &&
          t(reply.failed ? 'The server returned an error.' : 'Request completed in {time} ms.', {
            time: reply.elapsed,
          })}
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  );
};
