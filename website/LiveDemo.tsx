'use client';
import { Choice } from '@/ui/components/Choice';
import { Button } from '@/ui/components/Button';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Clock3, LoaderCircle, Play, Square, Terminal } from 'lucide-react';
import type { Operation } from '@/Types/openapi.types';
import { OperationRequest, useOperationRequest } from '@/api/hooks/useOperationRequest';
import { useSandbox } from '@/api/hooks/useSandbox';
import { canSend } from '@/lib/playground-policy';
import { jsonPreview } from '@/lib/json-preview';
import { formatTime, Timings } from '@/containers/Sections/Timings';
import { CodeBlock } from '@/ui/components/CodeBlock';
import { Copy } from '@/ui/components/Copy';

const samplePath = (op: Operation) =>
  op.parameters.reduce(
    (path, p) =>
      p.location === 'path'
        ? path.replace('{' + p.name + '}', encodeURIComponent(p.initial))
        : path,
    op.path
  );

interface DemoProps {
  operations: Operation[];
  onChange: (id: string) => void;
}

const DemoPanel = ({ operations, onChange }: DemoProps) => {
  const { op, draft, curl } = useOperationRequest();
  const { run, cancel, busy, result, history, error } = useSandbox(op);
  const [view, setView] = useState<'response' | 'payload' | 'curl' | 'timing'>('response');
  const command = view === 'curl';
  const showTiming = view === 'timing' && result;
  const example = op.responses[0]?.content[0]?.example ?? '';
  const payload = view === 'payload';
  const body = payload ? (draft.body ?? '') : (result?.text ?? example);
  const code = command ? curl : (jsonPreview(body).pretty ?? body);
  const live = canSend(op.method);
  const showCode = Boolean(code && (command || (!busy && !error)));
  return (
    <div className="panel demoPanel">
      <div className="demoTop">
        <Terminal size={17} /> API playground
        <span>{live ? 'Live sandbox' : 'Preview'}</span>
      </div>
      <div className="demoRequest">
        <label>
          <span data-method={op.method}>{op.method}</span>
          <Choice
            label="Demo endpoint"
            variant="demo"
            value={op.id}
            onChange={onChange}
            options={operations.map((item) => ({ value: item.id, label: samplePath(item) }))}
          />
        </label>
        {live && (
          <Button
            variant="primary"
            className="demoSend"
            type="button"
            onClick={() => {
              if (busy) return cancel();
              if (command || payload) setView('response');
              void run(draft);
            }}
          >
            {busy ? (
              <>
                <Square size={12} />
                Cancel
              </>
            ) : (
              <>
                <Play size={13} fill="currentColor" />
                Send
              </>
            )}
          </Button>
        )}
      </div>
      <div className="demoTabs" data-payload={Boolean(draft.body)}>
        <Button
          variant="plain"
          aria-pressed={view === 'response'}
          onClick={() => setView('response')}
        >
          Response
        </Button>
        {draft.body && (
          <Button variant="plain" aria-pressed={payload} onClick={() => setView('payload')}>
            Payload
          </Button>
        )}
        <Button variant="plain" aria-pressed={command} onClick={() => setView('curl')}>
          cURL
        </Button>
        {result && (
          <Button
            variant="plain"
            aria-pressed={view === 'timing'}
            onClick={() => setView('timing')}
          >
            <Clock3 size={14} /> Timing
          </Button>
        )}
        {!showTiming && (
          <Copy value={code} label={command ? 'Copy cURL' : 'Copy JSON'} disabled={!showCode} />
        )}
      </div>
      <div className="demoOutput">
        {showTiming ? (
          <div className="demoTiming" role="region" aria-label="Request timings" tabIndex={0}>
            <Timings result={result} history={history} />
          </div>
        ) : showCode && code ? (
          <CodeBlock value={code} wrap={command} />
        ) : error ? (
          <p role="alert">{error}</p>
        ) : (
          <p aria-hidden={busy}>
            <LoaderCircle size={16} className="spin" />
            {busy ? 'Sending request…' : 'Preparing preview…'}
          </p>
        )}
      </div>
      <div className="demoFooter">
        <div role="status">
          {busy ? (
            'Sending…'
          ) : error ? (
            'Request failed'
          ) : result ? (
            <>
              <strong data-success={result.status < 300}>
                {result.status}
                {result.status === 200 ? ' OK' : result.status === 202 ? ' Accepted' : ''}
              </strong>
              <span>
                <Clock3 size={13} />
                {formatTime(result.duration)}
              </span>
              <span>{result.bytes} B</span>
            </>
          ) : (
            'Example response'
          )}
        </div>
        <Link href={op.url}>
          Open playground
          <ArrowUpRight size={14} />
        </Link>
      </div>
    </div>
  );
};

export const LiveDemo = ({ operations }: { operations: Operation[] }) => {
  const [id, setId] = useState(operations[0].id);
  const op = operations.find((item) => item.id === id) ?? operations[0];
  return (
    <section className="playground productDemo" aria-label="Try the API">
      <OperationRequest key={op.id} op={op}>
        <DemoPanel operations={operations} onChange={setId} />
        {canSend(op.method) && (
          <div className="demoNote" aria-hidden="true">
            Try it live
            <svg width="85" height="60" viewBox="0 0 85 60" fill="none">
              <path d="M67 4C82 37 55 44 50 29C45 14 81 20 66 39C53 56 21 47 6 41M17 34 4 41 14 54" />
            </svg>
          </div>
        )}
      </OperationRequest>
    </section>
  );
};
