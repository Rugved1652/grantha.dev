'use client';

import { useMemo, useState } from 'react';
import { jsonPreview } from '@/lib/json-preview';
import { ArrowDownLeft, ArrowUpRight, Plug, Unplug, Send, Radio, Braces } from 'lucide-react';
import type { SocketChannel } from '@/Types/resources.types';
import type { useChannel } from '@/api/hooks/useChannel';
import { Button } from '@/ui/components/Button';
import { TextArea } from '@/ui/components/TextArea';
import { Copy } from '@/ui/components/Copy';
import { Choice, indexed } from '@/ui/components/Choice';
import { ResourceCode } from '@/ui/components/ResourceCode';
import { useText } from '@/ui/components/Language';
import { PlaygroundPanel } from './PlaygroundPanel';

type Frames = ReturnType<typeof useChannel>['frames'];

const EventLog = ({ frames, clear }: { frames: Frames; clear: () => void }) => {
  const t = useText();
  const [filter, setFilter] = useState('All');
  const visible = frames.filter(
    (frame) => filter === 'All' || (filter === 'Received') === frame.incoming
  );
  return (
    <section className="panel protocolLog" aria-label={t('Event log')}>
      <div className="protocolBar">
        <strong>
          {t('Event log')} {frames.length > 0 && <span>{frames.length}</span>}
        </strong>
        {frames.length > 0 && (
          <div className="frameFilters">
            {['All', 'Received', 'Sent'].map((option) => (
              <Button
                key={option}
                variant="plain"
                aria-pressed={filter === option}
                onClick={() => setFilter(option)}
              >
                {t(option)}
              </Button>
            ))}
          </div>
        )}
        <Button
          variant="plain"
          disabled={!frames.length}
          onClick={() => {
            setFilter('All');
            clear();
          }}
        >
          {t('Clear')}
        </Button>
      </div>
      {!frames.length ? (
        <div className="protocolEmpty">
          <Radio size={26} aria-hidden="true" />
          <p>{t('Connect and send a message to see live events here.')}</p>
        </div>
      ) : (
        <div className="frames" role="log" aria-label={t('Recent messages')}>
          {!visible.length && <p className="protocolEmpty">{t('No matching messages.')}</p>}
          {visible.map((frame, i) => (
            <details key={frame.id} open={i === 0} data-direction={frame.incoming ? 'in' : 'out'}>
              <summary>
                {frame.incoming ? (
                  <ArrowDownLeft size={16} aria-label={t('Received')} />
                ) : (
                  <ArrowUpRight size={16} aria-label={t('Sent')} />
                )}
                <code dir="ltr">{frame.label}</code>
                <span dir="ltr">{frame.bytes} B</span>
                {frame.elapsed !== undefined && (
                  <span className="elapsed" title={t('Time to next message')}>
                    {frame.elapsed} ms
                  </span>
                )}
                <time dir="ltr">{frame.time}</time>
              </summary>
              <ResourceCode
                label={t(frame.incoming ? 'Received' : 'Sent')}
                code={frame.text}
                copyLabel={t('Copy event')}
              />
            </details>
          ))}
        </div>
      )}
    </section>
  );
};

interface Props {
  connection: ReturnType<typeof useChannel>;
  address: string;
  ready: boolean;
  demo: boolean;
  messages: SocketChannel['messages'];
  index: number;
  select: (index: number) => void;
  value: string;
  setValue: (value: string) => void;
}

export const SocketPlayground = ({
  connection,
  address,
  ready,
  demo,
  messages,
  index,
  select,
  value,
  setValue,
}: Props) => {
  const t = useText();
  const { live, status, connect, disconnect, send, error, frames, clear, clearError } = connection;
  const idle = status === 'Disconnected';
  const enabled = status === 'Connected' && !!value.trim();
  const parsed = useMemo(() => jsonPreview(value, t), [value, t]);
  const formatted = parsed.error ? undefined : (parsed.pretty ?? value);
  const bytes = new TextEncoder().encode(value).byteLength;
  // Escape the template literal while preserving the exact text on the wire,
  // including numbers outside JavaScript's safe integer range.
  const literal = value.replace(/[\\`$]/g, '\\$&').replaceAll('\r', '\\r');
  const code = [
    'const socket = new WebSocket(' + JSON.stringify(address) + ');',
    'const message = `' + literal + '`;',
    '',
    'socket.addEventListener("message", (event) => {',
    '  console.log(event.data);',
    '});',
    '',
    'socket.addEventListener("open", () => {',
    '  socket.send(message);',
    '});',
    '',
    '// socket.close();',
  ].join('\n');
  const invalid = (
    <p role="alert" className="feedback error">
      {t('Enter a valid JSON message.')}
    </p>
  );
  return (
    <PlaygroundPanel
      className="protocolSandbox"
      ready={ready}
      enabled={enabled}
      resetLabel="Reset message"
      reset={() => select(index)}
      preview={
        formatted ? (
          <ResourceCode
            label={t('Message') + ' · ' + bytes + ' B'}
            code={formatted}
            copyLabel={t('Copy message preview')}
          />
        ) : (
          invalid
        )
      }
      code={
        formatted ? (
          <ResourceCode label="JavaScript" code={code} copyLabel={t('Copy WebSocket code')} />
        ) : (
          invalid
        )
      }
      result={<EventLog frames={frames} clear={clear} />}
    >
      <form
        className="protocolInputs"
        onSubmit={(event) => {
          event.preventDefault();
          if (enabled) send(value);
        }}
      >
        <div className="protocolAddress">
          <div>
            <span role="status" className="connectionState" data-live={status === 'Connected'}>
              {t(status)}
            </span>
            <code dir="ltr">{address}</code>
          </div>
          <Button
            variant="plain"
            className="protocolButton"
            type="button"
            disabled={!live || !ready}
            onClick={idle ? connect : disconnect}
          >
            {idle ? <Plug size={15} /> : <Unplug size={15} />}
            {t(idle ? 'Connect' : 'Disconnect')}
          </Button>
        </div>
        <p className="protocolNote">
          {t(
            !live
              ? 'Live requests are disabled on this site.'
              : demo
                ? 'Sample data only. Disconnecting ends your subscription.'
                : 'Connect only to a server you trust. Keep secrets out of messages.'
          )}
        </p>
        {messages.length > 0 && (
          <label>
            {t('Message')}
            <Choice
              label={t('Message example')}
              value={index}
              onChange={select}
              options={indexed(messages, (item) => item.title)}
            />
          </label>
        )}
        <div className="protocolEditor" dir="ltr">
          <div className="protocolBar">
            <span>JSON · {bytes} B</span>
            <Button
              variant="plain"
              type="button"
              disabled={!formatted}
              onClick={() => {
                if (formatted) setValue(formatted);
              }}
            >
              <Braces size={14} /> {t('Format')}
            </Button>
            <Copy label="Copy message" text="Copy" value={value} />
          </div>
          <TextArea>
            <TextArea.Input
              aria-label={t('JSON message')}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                clearError();
              }}
              spellCheck={false}
              rows={5}
            />
          </TextArea>
        </div>
        <Button variant="plain" type="submit" className="protocolButton" disabled={!enabled}>
          <Send size={14} />
          {t('Send message')}
        </Button>
        {error && <p role="alert">{t(error)}</p>}
      </form>
    </PlaygroundPanel>
  );
};
