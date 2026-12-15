'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Play, Square, Terminal } from 'lucide-react';
import type { Operation } from '@/Types/openapi.types';
import { OperationRequest, useOperationRequest } from '@/api/hooks/useOperationRequest';
import { useSandbox } from '@/api/hooks/useSandbox';
import { canSend } from '@/lib/playground-policy';
import { jsonPreview } from '@/lib/json-preview';
import { useText } from '@/ui/components/Language';
import { Choice } from '@/ui/components/Choice';
import { Button } from '@/ui/components/Button';
import { Copy } from '@/ui/components/Copy';
import { BodyViewer } from '@/ui/components/BodyViewer';
import { formatTime } from './Timings';

interface Props {
  operations: Operation[];
  initial?: string;
}

const Tester = ({
  operations,
  onPick,
}: {
  operations: Operation[];
  onPick: (id: string) => void;
}) => {
  const { op, draft, curl, request } = useOperationRequest();
  const { result, error, busy, run, cancel } = useSandbox(op);
  const [payload, showPayload] = useState(false);
  const t = useText();
  const body = result && !payload ? result.text : draft.body;
  const auth = op.id === 'listWebhooks';
  const submit = () => {
    if (busy) return cancel();
    showPayload(false);
    // Only the built-in sandbox mounts this component. Keep the test token
    // local to one request, independent of the reader's credentials.
    void run(
      auth ? { ...draft, secrets: { apiKey: 'grantha_demo', bearerAuth: 'grantha_demo' } } : draft
    );
  };
  return (
    <section className="quickTry" aria-label={t('Try the sandbox')}>
      <div className="quickHeading">
        <strong>
          <Terminal size={16} />
          {t('Try the sandbox')}
        </strong>
        <span>{t('Sample data · Changes are temporary')}</span>
      </div>
      <div className="quickActions">
        <Choice
          label={t('Sample operation')}
          value={op.id}
          onChange={onPick}
          options={operations.map((item) => ({
            value: item.id,
            label: item.title,
            description: item.method,
          }))}
        />
        <code dir="ltr">
          <b>{op.method}</b>
          {request?.url.replace(/^https?:\/\/[^/]+\/sandbox/, '') ?? op.path}
        </code>
        <Button
          variant="plain"
          className="protocolButton"
          onClick={submit}
          disabled={!canSend(op.method) || !request}
        >
          {busy ? <Square size={13} /> : <Play size={13} fill="currentColor" />}
          {t(busy ? 'Cancel' : 'Send request')}
        </Button>
      </div>
      {auth && (
        <p className="quickAuth">
          {t('Public test key')} <code>grantha_demo</code>
          <Copy label="Copy demo key" value="grantha_demo" />
        </p>
      )}
      <div className="quickTools">
        <Link href={op.url}>
          {t('Open full playground')}
          <ArrowUpRight size={14} />
        </Link>
        {draft.body && (
          <Button variant="plain" onClick={() => showPayload(!payload)} aria-expanded={payload}>
            {t(payload ? 'Hide payload' : 'View payload')}
          </Button>
        )}
        <Copy label="Copy cURL" text="Copy cURL" value={curl} disabled={!curl} />
      </div>
      {!canSend(op.method) && <p>{t('Live requests are disabled on this site.')}</p>}
      {error && <p role="alert">{error}</p>}
      {(payload || result) && body && (
        <div className="playground quickOutput">
          <div className="panel">
            <div className="resourceCodeHead">
              <span role="status">
                {payload
                  ? t('Request body')
                  : result &&
                    result.status +
                      ' · ' +
                      formatTime(result.duration) +
                      ' · ' +
                      result.bytes +
                      ' B'}
              </span>
              <Copy label="Copy JSON" text="Copy JSON" value={jsonPreview(body).pretty ?? body} />
            </div>
            <BodyViewer
              key={payload ? 'request' : 'response'}
              raw={body}
              defaultWrap
              fileName={payload ? 'payload' : 'response'}
            />
          </div>
        </div>
      )}
    </section>
  );
};

export const QuickTry = ({ operations, initial }: Props) => {
  const [id, setId] = useState(initial);
  const op = operations.find((item) => item.id === id) ?? operations[0];
  if (!op) return null;
  return (
    <OperationRequest op={op} key={op.id}>
      <Tester operations={operations} onPick={setId} />
    </OperationRequest>
  );
};
