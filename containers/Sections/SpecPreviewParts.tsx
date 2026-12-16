import Link from 'next/link';
import type { ReactNode } from 'react';
import type { SocketChannel } from '@/Types/resources.types';
import { ArrowUpRight, Braces as BracesIcon, LockKeyhole } from 'lucide-react';
import type { Translate } from '@/lib/languages';
import type { PreviewItem } from '@/lib/openapi/previews';
import {
  atPointer,
  pointer,
  pointerKeys,
  previewHash,
  resolvePreviewSchema,
} from '@/lib/openapi/explorer';
import { field } from '@/lib/openapi/schema';
import { object, str, type Node } from '@/lib/openapi/values';
import { useText } from '@/ui/components/Language';
import { Method } from '@/ui/components/Method';
import { Copy } from '@/ui/components/Copy';
import { Choice, indexed } from '@/ui/components/Choice';
import { DocsLink } from '@/ui/components/DocsLink';
import { ResourceCode } from '@/ui/components/ResourceCode';
import { Description } from '@/ui/components/Description';
import { SchemaFields } from './SchemaFields';

type Part = { field: string; label: string; body?: ReactNode; primary?: boolean };
type Operation = Extract<PreviewItem, { operation: unknown }>['operation'];
type Route = Extract<PreviewItem, { routes: unknown }>['routes'][number];

const Endpoints = ({ routes }: { routes: Route[] }) => (
  <div className="previewRoutes">
    {routes.map((op) => {
      const label = (
        <>
          <Method method={op.method} /> <code dir="ltr">{op.path}</code>
          <ArrowUpRight size={14} />
        </>
      );
      return op.url.startsWith('#') ? (
        <a key={op.url} href={op.url}>
          {label}
        </a>
      ) : (
        <Link key={op.url} href={op.url} prefetch={false}>
          {label}
        </Link>
      );
    })}
  </div>
);

const Payload = ({ media }: { media: Operation['responses'][number]['media'] }) => {
  const t = useText();
  if (!media) return null;
  return media.example ? (
    <ResourceCode label={media.mime} code={media.example} copyLabel={t('Copy example')} />
  ) : (
    <code>{media.mime}</code>
  );
};

type ExamplePicker = { example: string; choose: (value: string) => void };

const Responses = ({
  items,
  example,
  choose,
}: ExamplePicker & { items: Operation['responses'] }) => {
  const t = useText();
  const selected = items.find(({ status }) => status === example) ?? items[0];
  return (
    <>
      <div className="exampleStatuses">
        {items.map(({ status }) => (
          <button
            key={status}
            type="button"
            aria-pressed={selected.status === status}
            aria-label={t('Response {status}', { status })}
            onClick={() => choose(status)}
          >
            {status}
          </button>
        ))}
      </div>
      <Description>{selected.description}</Description>
      <Payload media={selected.media} />
    </>
  );
};

const Messages = ({
  messages,
  example,
  choose,
}: ExamplePicker & { messages: SocketChannel['messages'] }) => {
  const t = useText();
  const index = Math.max(
    0,
    messages.findIndex(({ sourceIndex }) => String(sourceIndex) === example)
  );
  return (
    <>
      <Choice
        variant="compact"
        label={t('Message example')}
        value={index}
        onChange={(i) => choose(String(messages[i].sourceIndex))}
        options={indexed(messages, (message) => message.title)}
      />
      <ResourceCode code={messages[index].json} label="JSON" copyLabel={t('Copy message')} />
    </>
  );
};

const Schema = ({ schema, name, doc }: { schema: unknown; name: string; doc: Node }) => {
  const t = useText();
  const ref = str(object(schema).$ref);
  const keys = pointerKeys(ref);
  if (keys.length && atPointer(doc, keys) !== undefined) {
    const id = pointer(...keys);
    const model = keys[0] === 'definitions' || (keys[0] === 'components' && keys[1] === 'schemas');
    return (
      <a className="previewRef" href={model ? previewHash(id) : id}>
        <BracesIcon size={15} />
        {keys.at(-1)} <ArrowUpRight size={14} />
      </a>
    );
  }
  const item = field(name, resolvePreviewSchema(schema, doc), false);
  return <SchemaFields t={t} items={item.fields.length ? item.fields : [item]} />;
};

const primary = (field: string, label: string, body?: ReactNode): Part => ({
  field,
  label,
  body,
  primary: true,
});

// Keep each preview section paired with a key from its original JSON object.
// Generated or inherited values are still shown, without a misleading highlight.
export const previewParts = (
  item: PreviewItem,
  doc: Node,
  raw: Node,
  t: Translate,
  example: string
): Part[] => {
  const choose = (field: string) => (value: string) =>
    window.location.replace(previewHash(item.id, field, value));
  const parts: Part[] = [];
  const add = (field: string, title: string, body: ReactNode) => {
    parts.push({ field, label: t(title), body });
  };
  const details = (text: string) => {
    if (text) add('description', 'Description', <Description>{text}</Description>);
  };
  const endpoints = (routes: Route[]) => {
    if (routes.length) add('', 'Endpoints', <Endpoints routes={routes} />);
  };
  const snippet = (field: string, title: string, code: string, label = 'JSON') =>
    add(
      field,
      title,
      <ResourceCode code={code} label={label} copyLabel={t('Copy {name}', { name: t(title) })} />
    );

  if ('operation' in item) {
    const op = item.operation;
    parts.push(
      primary(
        raw.summary ? 'summary' : 'operationId',
        op.title || item.label,
        <div className="previewPath">
          <Method method={op.method} />
          <code dir="ltr">{op.path}</code>
          <Copy label="Copy path" value={op.path} />
        </div>
      )
    );
    details(op.description);
    if (op.security.length)
      add(
        'security',
        'Authorization',
        <div className="specPills">
          {op.security.map((name) => (
            <span key={name}>
              <LockKeyhole size={12} />
              {name}
            </span>
          ))}
        </div>
      );
    if (op.parameters.length)
      add(
        'parameters',
        'Parameters',
        <dl className="previewFields">
          {op.parameters.map((param) => (
            <div key={param.name + ':' + param.location}>
              <dt>
                <code>{param.name}</code>
                {param.required && <small>{t('Required')}</small>}
              </dt>
              <dd>{param.type}</dd>
              <dd>{param.location}</dd>
            </div>
          ))}
        </dl>
      );
    if (op.body)
      add(
        'requestBody',
        'Request body',
        <>
          {op.body.required && <span className="isRequired">{t('Required')}</span>}
          <Payload media={op.body.media} />
        </>
      );
    if (op.responses.length)
      add(
        'responses',
        'Responses',
        <Responses items={op.responses} example={example} choose={choose('responses')} />
      );
  } else if (item.kind === 'mcp') {
    if ('server' in item) {
      const server = item.server;
      parts.push(primary('title', server.title || t('Server details')));
      details(server.description);
      if (server.protocol) add('protocolVersion', 'Protocol', <code>{server.protocol}</code>);
      if (server.servers.length)
        add(
          'servers',
          'Servers',
          server.servers.map((s, i) => (
            <div key={i} className="copyLine">
              <code>{s.url}</code>
              <Copy label="Copy server URL" value={s.url} />
            </div>
          ))
        );
      if (server.capabilities.length)
        add(
          'capabilities',
          'Capabilities',
          <div className="specPills">
            {server.capabilities.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
        );
      for (const { field, members } of item.groups) {
        const title = field === 'tools' ? 'Tools' : field === 'prompts' ? 'Prompts' : 'Resources';
        add(
          field,
          title,
          <div className="previewRoutes">
            {members.map(({ id, label }) => (
              <a key={id} href={previewHash(id)}>
                {label}
                <ArrowUpRight size={14} />
              </a>
            ))}
          </div>
        );
      }
    } else {
      const entry = item.entry;
      parts.push(
        primary(
          entry.title ? 'title' : 'name',
          item.label,
          <div className="copyLine">
            <code>{entry.name}</code>
            <Copy label={t('Copy {name}', { name: entry.name })} value={entry.name} />
          </div>
        )
      );
      details(entry.description);
      if (entry.uri)
        add(
          'uri',
          'URI',
          <div className="copyLine">
            <code>{entry.uri}</code>
            <Copy label="Copy URI" value={entry.uri} />
          </div>
        );
      if (entry.mimeType) add('mimeType', 'Media type', <code>{entry.mimeType}</code>);
      if (entry.arguments.length)
        add(
          'arguments',
          'Arguments',
          <dl className="promptArguments">
            {entry.arguments.map((arg, i) => (
              <div key={i}>
                <dt>
                  <code>{arg.name}</code> <span>{t(arg.required ? 'Required' : 'Optional')}</span>
                </dt>
                <dd>{arg.description}</dd>
              </div>
            ))}
          </dl>
        );
      if (entry.security) snippet('security', 'Security requirements', entry.security);
      if (entry.input)
        add(
          'inputSchema',
          'Input schema',
          <Schema doc={doc} name={entry.name} schema={raw.inputSchema} />
        );
      if (entry.output)
        add(
          'outputSchema',
          'Output schema',
          <Schema doc={doc} name={entry.name} schema={raw.outputSchema} />
        );
      if (item.endpoint) endpoints([item.endpoint]);
    }
  } else if (item.kind === 'websockets') {
    const { channel } = item;
    parts.push(primary(raw.title ? 'title' : 'name', channel.title));
    add(
      'url',
      'WebSocket URL',
      <div className="copyLine">
        <code>{channel.url}</code>
        <Copy label="Copy WebSocket URL" value={channel.url} />
      </div>
    );
    details(channel.description);
    if (channel.messages.length)
      add(
        'messages',
        'Outgoing messages',
        <Messages messages={channel.messages} example={example} choose={choose('messages')} />
      );
    if (channel.incoming) snippet('incoming', 'Incoming message example', channel.incoming);
  } else if (item.kind === 'sdks') {
    if ('sdk' in item) {
      const { sdk } = item;
      parts.push(
        primary(
          raw.name ? 'name' : raw.package ? 'package' : 'language',
          sdk.name,
          <div className="specPills">
            {sdk.language && <span>{sdk.language}</span>}
            {sdk.version && <span>{sdk.version}</span>}
          </div>
        )
      );
      details(sdk.description);
      if (sdk.install) snippet('install', 'Installation', sdk.install, 'Shell');
      if (sdk.usage) snippet('usage', 'Usage', sdk.usage, sdk.language || t('Usage'));
      if (sdk.docs || sdk.repository)
        add(
          '',
          'Links',
          <div className="docLinks">
            {sdk.docs && <DocsLink link={{ url: sdk.docs, description: t('SDK documentation') }} />}
            {sdk.repository && (
              <DocsLink link={{ url: sdk.repository, description: t('Repository') }} />
            )}
          </div>
        );
    } else {
      parts.push(
        primary(
          raw.label ? 'label' : raw.lang ? 'lang' : 'language',
          item.sample.label,
          <Endpoints routes={[item.endpoint]} />
        )
      );
      if (item.sample.link)
        add(
          'source',
          'Code example',
          <DocsLink link={{ url: item.sample.link, description: item.sample.label }} />
        );
      else snippet('source', 'Code example', item.sample.source, item.sample.language);
    }
  } else if (item.kind === 'auth') {
    const type = str(raw.type);
    const scheme = str(raw.scheme) || type;
    parts.push(
      primary(
        'type',
        item.label,
        <div className="specPills">
          <span>{scheme}</span>
        </div>
      )
    );
    details(str(raw.description));
    if (type === 'apiKey' || type === 'http' || type === 'basic') {
      const name = str(raw.name) || 'Authorization';
      const prefix = scheme === 'bearer' ? 'Bearer ' : scheme === 'basic' ? 'Basic ' : '';
      add(
        type === 'apiKey' ? 'name' : 'scheme',
        'Authorization',
        <div className="previewSecret">
          <span>
            {name} · {str(raw.in) || 'header'}
          </span>
          <code>
            <LockKeyhole size={14} />
            {prefix}••••••••
          </code>
        </div>
      );
    }
    if (raw.flows)
      add(
        'flows',
        'OAuth flows',
        <div className="specPills">
          {Object.keys(object(raw.flows)).map((flow) => (
            <span key={flow}>{flow}</span>
          ))}
        </div>
      );
    endpoints(item.routes);
  } else if (item.kind === 'schemas') {
    const name = item.label;
    const key =
      ['properties', 'items', 'allOf', 'oneOf', 'anyOf', 'enum', '$ref', 'type'].find((k) =>
        Object.hasOwn(raw, k)
      ) ?? '';
    parts.push(primary('title', str(raw.title) || name));
    details(str(raw.description));
    add(
      key,
      'Schema',
      <Schema doc={doc} name={name} schema={atPointer(doc, pointerKeys(item.id))} />
    );
    endpoints(item.routes);
  } else if (item.kind === 'overview') {
    parts.push(
      primary(
        item.section === 'info' ? 'title' : item.section === 'tags' ? 'name' : 'url',
        item.label
      )
    );
    if (raw.version) add('version', 'API version', <code>{str(raw.version)}</code>);
    details(str(raw.description));
    endpoints(item.routes);
  }
  return parts;
};
