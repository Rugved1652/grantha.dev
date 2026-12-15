'use client';

import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plug, Unplug, Send, RotateCcw, Radio } from 'lucide-react';
import type { SocketChannel } from '@/Types/resources.types';
import { socketUrl } from '@/lib/openapi/channels';
import { useOrigin } from '@/api/hooks/useOrigin';
import { useChannel } from '@/api/hooks/useChannel';
import { Button } from '@/ui/components/Button';
import { TextArea } from '@/ui/components/TextArea';
import { Copy } from '@/ui/components/Copy';
import { Choice, indexed } from '@/ui/components/Choice';
import { ResourceCode } from '@/ui/components/ResourceCode';
import { useText } from '@/ui/components/Language';

export const SocketPlayground = ({ channel, demo }: { channel: SocketChannel; demo: boolean }) => {
  const t = useText();
  const origin = useOrigin();
  const address = socketUrl(channel.url, origin) ?? '';
  const { live, status, connect, disconnect, send, error, frames, clear } = useChannel(address);
  const { messages } = channel;
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState(messages[0]?.json ?? '{}');
  const select = (next: number) => {
    setIndex(next);
    setValue(messages[next]?.json ?? '{}');
  };
  const idle = status === 'Disconnected';
  return (
    <>
      <div className="protocolAddress">
        <div className="copyLine">
          <code dir="ltr">{address}</code>
          <Copy label="Copy WebSocket URL" value={address} disabled={!origin} />
        </div>
        <Button
          variant="plain"
          className="protocolButton"
          disabled={!live || !origin}
          onClick={idle ? connect : disconnect}
        >
          {idle ? <Plug size={15} /> : <Unplug size={15} />}
          {t(idle ? 'Connect' : 'Disconnect')}
        </Button>
      </div>
      <p className="resourceNote">
        {t(
          !live
            ? 'Live requests are disabled on this site.'
            : demo
              ? 'This connection uses sample data. Events stay in this tab and expire on disconnect.'
              : 'Connect only to a server you trust. Keep secrets out of messages.'
        )}
      </p>
      <div className="protocolBox">
        <div className="protocolInputs">
          <div className="protocolBar">
            <strong>{t('Message')}</strong>
            <span role="status" className="connectionState" data-live={status === 'Connected'}>
              {t(status)}
            </span>
          </div>
          {messages.length > 0 && (
            <Choice
              label={t('Message example')}
              value={index}
              onChange={select}
              options={indexed(messages, (item) => item.title)}
            />
          )}
          <div className="protocolEditor" dir="ltr">
            <div className="protocolBar">
              <span>JSON</span>
              <Button
                variant="plain"
                aria-label={t('Reset message')}
                title={t('Reset message')}
                onClick={() => select(index)}
              >
                <RotateCcw size={14} />
              </Button>
              <Copy label="Copy message" value={value} />
            </div>
            <TextArea>
              <TextArea.Input
                aria-label={t('JSON message')}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                spellCheck={false}
                rows={5}
              />
            </TextArea>
          </div>
          <Button
            variant="plain"
            className="protocolButton"
            onClick={() => send(value)}
            disabled={status !== 'Connected' || !value.trim()}
          >
            <Send size={14} />
            {t('Send message')}
          </Button>
          {error && <p role="alert">{t(error)}</p>}
        </div>
        <section className="protocolLog" aria-label={t('Event log')}>
          <div className="protocolBar">
            <strong>{t('Event log')}</strong>
            <Button variant="plain" disabled={!frames.length} onClick={clear}>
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
              {frames.map((frame, i) => (
                <details key={frame.id} open={i === 0}>
                  <summary>
                    {frame.incoming ? (
                      <ArrowDownLeft size={16} aria-label={t('Received')} />
                    ) : (
                      <ArrowUpRight size={16} aria-label={t('Sent')} />
                    )}
                    <code dir="ltr">{frame.label}</code>
                    {frame.elapsed !== undefined && (
                      <span title={t('Time to next message')}>{frame.elapsed} ms</span>
                    )}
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
      </div>
    </>
  );
};
