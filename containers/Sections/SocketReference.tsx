import { Radio } from 'lucide-react';
import type { SocketChannel } from '@/Types/resources.types';
import type { Translate } from '@/lib/languages';
import { Description } from '@/ui/components/Description';
import { ResourceCode } from '@/ui/components/ResourceCode';
import { DocsLink } from '@/ui/components/DocsLink';
import { SocketPlayground } from './SocketPlayground';
import { pointer } from '@/lib/openapi/explorer';

export const SocketReference = ({
  channels,
  demo,
  t,
}: {
  channels: SocketChannel[];
  demo: boolean;
  t: Translate;
}) => (
  <>
    {channels.map((channel, index) => (
      <section key={channel.name + index} className="resourceCard">
        <div className="resourceTitle">
          <Radio size={19} aria-hidden="true" />
          <h2>{channel.title}</h2>
          <code>{channel.name}</code>
        </div>
        <Description>{channel.description}</Description>
        <SocketPlayground channel={channel} demo={demo} />
        {channel.incoming && (
          <details className="mcpSchema">
            <summary>{t('Incoming message example')}</summary>
            <ResourceCode
              label="JSON"
              code={channel.incoming}
              copyLabel={t('Copy incoming example')}
            />
          </details>
        )}
        <div className="docLinks">
          <DocsLink
            link={{
              url: '/specification' + pointer('x-websockets', String(channel.index)),
              description: t('View in OpenAPI'),
            }}
          />
          {demo && <DocsLink link={{ url: '/guides/events', description: t('Events guide') }} />}
        </div>
      </section>
    ))}
  </>
);
