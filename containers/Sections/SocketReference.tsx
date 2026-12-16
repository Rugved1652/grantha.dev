'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import type { SocketChannel } from '@/Types/resources.types';
import { pointer } from '@/lib/openapi/explorer';
import { socketUrl } from '@/lib/openapi/channels';
import { useChannel } from '@/api/hooks/useChannel';
import { useOrigin } from '@/api/hooks/useOrigin';
import { useText } from '@/ui/components/Language';
import { Button } from '@/ui/components/Button';
import { Copy } from '@/ui/components/Copy';
import { Description } from '@/ui/components/Description';
import { DocsLink } from '@/ui/components/DocsLink';
import { Method } from '@/ui/components/Method';
import { SchemaFields } from './SchemaFields';
import { SchemaView } from './SchemaView';
import { SocketPlayground } from './SocketPlayground';

interface Props {
  heading: ReactNode;
  channel: SocketChannel;
  directory?: { url: string; title: string; sourceIndex: number }[];
  demo: boolean;
}

export const SocketReference = ({ heading, channel, directory, demo }: Props) => {
  const { messages, incoming, incomingSchema } = channel;
  const t = useText();
  const origin = useOrigin();
  const address = socketUrl(channel.url, origin) ?? '';
  const connection = useChannel(address);
  const [index, setIndex] = useState(0);
  const message = messages[index];
  const [value, setValue] = useState(messages[0]?.json ?? '{}');
  useEffect(() => {
    const openMessage = () => {
      const next = messages.findIndex(
        ({ sourceIndex }) => location.hash === '#message-' + sourceIndex
      );
      if (next < 0) return;
      setIndex(next);
      setValue(messages[next].json);
    };
    openMessage();
    window.addEventListener('hashchange', openMessage);
    return () => window.removeEventListener('hashchange', openMessage);
  }, [messages]);
  const select = (next: number) => {
    connection.clearError();
    if (messages[next])
      window.history.replaceState(
        window.history.state,
        '',
        '#message-' + messages[next].sourceIndex
      );
    setIndex(next);
    setValue(messages[next]?.json ?? '{}');
  };
  const local = demo && /^\/sandbox\/v[12]\/socket$/.test(channel.url);
  return (
    <>
      <article className="manual protocolManual" id={'channel-' + channel.index}>
        {heading}
        {directory && (
          <nav className="channelLinks" aria-label={t('Channels')}>
            {directory.map((entry, i) => (
              <Link
                key={entry.url}
                id={i ? 'channel-' + entry.sourceIndex : undefined}
                href={entry.url}
              >
                {entry.title}
                <ArrowUpRight size={14} />
              </Link>
            ))}
          </nav>
        )}
        <div className="endpoint">
          <Method method="WS" />
          <code dir="ltr">{address}</code>
          <Copy label="Copy WebSocket URL" value={address} disabled={!origin} />
        </div>
        <Description>{channel.description}</Description>
        <div className="operationDocs">
          <DocsLink
            link={{
              url: '/specification' + pointer('x-websockets', String(channel.index)),
              description: t('View in OpenAPI'),
            }}
          />
          {local && <DocsLink link={{ url: '/guides/events', description: t('Events guide') }} />}
          <a className="jump" href="#playground">
            {t('Playground')}
            <ArrowDown size={14} />
          </a>
        </div>
        {message && (
          <section>
            <h2 className="directionTitle">
              <ArrowUpRight size={17} />
              {t('Outgoing messages')} <span>{messages.length}</span>
            </h2>
            <div className="messageOptions" role="group" aria-label={t('Outgoing messages')}>
              {messages.map((item, i) => (
                <Button
                  variant="plain"
                  key={item.sourceIndex}
                  id={'message-' + item.sourceIndex}
                  aria-pressed={index === i}
                  onClick={() => select(i)}
                >
                  {item.title}
                </Button>
              ))}
            </div>
            <Description>{message.description}</Description>
            <SchemaView key={index} label={message.title} value={message.json} json>
              {message.schema && (
                <SchemaFields
                  t={t}
                  items={message.schema.fields.length ? message.schema.fields : [message.schema]}
                />
              )}
            </SchemaView>
          </section>
        )}
        {incoming && (
          <section>
            <h2 className="directionTitle received">
              <ArrowDownLeft size={17} />
              {t('Incoming message example')}
            </h2>
            <SchemaView label={t('Incoming message example')} value={incoming} json>
              {incomingSchema && (
                <SchemaFields
                  t={t}
                  items={incomingSchema.fields.length ? incomingSchema.fields : [incomingSchema]}
                />
              )}
            </SchemaView>
          </section>
        )}
      </article>
      <div id="playground">
        <SocketPlayground
          connection={connection}
          address={address}
          ready={!!origin}
          demo={local}
          messages={messages}
          index={index}
          select={select}
          value={value}
          setValue={setValue}
        />
      </div>
    </>
  );
};
