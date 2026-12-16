import { Choice, indexed } from '@/ui/components/Choice';
import { useText } from '@/ui/components/Language';
import Tabs from '@/ui/components/Tab';
import { Button } from '@/ui/components/Button';
import { Spinner } from '@/ui/components/Spinner';
import { Timings, formatTime } from './Timings';
import { useEffect, useRef, useState } from 'react';
import { Clock3, Database, CircleAlert, Activity } from 'lucide-react';
import type { Operation } from '@/Types/openapi.types';
import type { Result, Timing } from '@/Types/sandbox.types';
import { BinaryBody } from '@/ui/components/BinaryBody';
import { BodyViewer } from '@/ui/components/BodyViewer';
import { HeadersTable } from '@/ui/components/HeadersTable';
import { Copy } from '@/ui/components/Copy';

const views = ['Body', 'Headers', 'Timing', 'Examples'];

const formatSize = (bytes: number) =>
  bytes < 1024 ? bytes + ' B' : (bytes / 1024).toFixed(1) + ' KB';
const statusLabel = (code: string) => {
  const names: Record<string, string> = {
    '200': 'OK',
    '201': 'Created',
    '202': 'Accepted',
    '204': 'No Content',
    '400': 'Bad Request',
    '401': 'Unauthorized',
    '403': 'Forbidden',
    '404': 'Not Found',
    '409': 'Conflict',
    '422': 'Unprocessable',
    '429': 'Rate Limited',
    '500': 'Server Error',
  };
  return [code, names[code]].filter(Boolean).join(' ');
};

interface ResponseProps {
  op: Operation;
  busy: boolean;
  error: string;
  result?: Result;
  history: Timing[];
}
export const ResponsePanel = ({ op, busy, error, result: live, history }: ResponseProps) => {
  const t = useText();
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = panel.current;
    if (!element || (!live && !error)) return;
    const column = element.closest('#playground');
    if (column && column.scrollHeight > column.clientHeight) {
      column.scrollTop = column.scrollHeight - column.clientHeight;
    } else if (element.getBoundingClientRect().top > window.innerHeight - 130) {
      element.scrollIntoView({ block: 'nearest' });
    }
  }, [live, error]);
  const [index, setIndex] = useState(0);
  const [tab, setTab] = useState('Body');
  const result = tab === 'Examples' ? undefined : live;
  const example = op.responses[index];
  const [media, setMedia] = useState(0);
  const [named, setNamed] = useState(0);
  const content = example?.content[media];
  const status = result ? String(result.status) : example?.status;
  const value = result
    ? tab === 'Headers'
      ? Object.entries(result.headers)
          .map(([k, v]) => k + ': ' + v)
          .join('\n')
      : result.text
    : (content?.examples[named]?.value ?? content?.example);
  const detail = busy ? (
    <p className="feedback" role="status">
      <Spinner size="sm" aria-hidden="true" />
      {t('Sending request…')}
    </p>
  ) : error ? (
    <p className="feedback error" role="alert">
      <CircleAlert size={16} />
      {error}
    </p>
  ) : (
    <>
      {!result && content && (example.content.length > 1 || content.examples.length > 1) && (
        <div className="exampleOptions">
          {example.content.length > 1 && (
            <Choice
              label={t('Response content type')}
              value={media}
              onChange={(value) => {
                setMedia(value);
                setNamed(0);
              }}
              options={indexed(example.content, (item) => item.mime)}
            />
          )}
          {content.examples.length > 1 && (
            <Choice
              label={t('Named response example')}
              value={named}
              onChange={setNamed}
              options={indexed(content.examples, (item) => item.name)}
            />
          )}
        </div>
      )}
      {result && tab === 'Timing' ? (
        <Timings result={result} history={history} />
      ) : result && tab === 'Headers' ? (
        <HeadersTable headers={result.headers} />
      ) : result?.binary ? (
        <BinaryBody blob={result.binary} truncated={result.truncated} />
      ) : (
        <>
          {result?.truncated && <p className="feedback">{t('Showing only the first 1 MiB.')}</p>}
          {value ? (
            <BodyViewer
              key={status + '-' + media + '-' + named + '-' + Boolean(result)}
              raw={value}
            />
          ) : (
            <p className="feedback">
              {result ? t('Empty response') : example?.description || t('No example available.')}
            </p>
          )}
        </>
      )}
    </>
  );

  return (
    <section ref={panel} className="response panel" aria-label={t('Response')}>
      <div className="responseTitle">
        <h2>{t('Response')}</h2>
        {!busy && !error && status && (
          <>
            {!result && <span className="example">{t('Example')}</span>}
            <div className="resultStats" role="status">
              {!result && op.responses.length > 1 ? (
                <span className="status" data-code={status[0]}>
                  <Choice
                    label={t('Response example')}
                    variant="inline"
                    value={index}
                    onChange={(value) => {
                      setIndex(value);
                      setMedia(0);
                      setNamed(0);
                    }}
                    options={indexed(op.responses, (item) => statusLabel(item.status))}
                  />
                </span>
              ) : (
                <span className="status" data-code={status[0]}>
                  {statusLabel(status)}
                </span>
              )}
              {result && (
                <>
                  <Button
                    variant="plain"
                    type="button"
                    onClick={() => setTab(tab === 'Timing' ? 'Body' : 'Timing')}
                    title={t('Timing details')}
                  >
                    <Clock3 size={13} />
                    {formatTime(result.duration)}
                  </Button>
                  <span title={t('Decoded body size')}>
                    <Database size={13} />
                    {formatSize(result.bytes)}
                    {result.truncated ? ' +' : ''}
                  </span>
                </>
              )}
            </div>
            {value && tab !== 'Timing' && (
              <Copy
                label={tab === 'Headers' ? 'Copy headers' : 'Copy response'}
                hint={tab === 'Headers' ? 'Copy headers' : 'Copy original body'}
                value={value}
              />
            )}
          </>
        )}
      </div>
      {live ? (
        <Tabs variant="panel" value={tab} onValueChange={setTab}>
          <Tabs.List className="resultTabs" aria-label={t('Response views')}>
            {views.map((view) => (
              <Tabs.Trigger value={view} key={view}>
                {view === 'Timing' && <Activity size={14} />}
                {t(view)}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {views.map((view) => (
            <Tabs.Content value={view} key={view}>
              {detail}
            </Tabs.Content>
          ))}
        </Tabs>
      ) : (
        detail
      )}
    </section>
  );
};
