import { documentLink } from '@/lib/routes';
import { DemoHelp } from '@/examples/DemoHelp';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { Catalog } from '@/Types/openapi.types';
import { Method } from '@/ui/components/Method';
import { Description } from '@/ui/components/Description';
import { OperationRequest } from '@/api/hooks/useOperationRequest';
import { Playground } from './Playground';
import { DemoLinks } from './DemoLinks';
import { QuickTry } from './QuickTry';

interface GuideProps {
  catalog: Catalog;
  prefix?: string;
  language?: string;
  components?: import('mdx/types').MDXComponents;
  className?: string;
  operationId?: string;
  content: React.ComponentType<{ components: import('mdx/types').MDXComponents }>;
}

export const Guide = ({
  catalog,
  prefix = '',
  language,
  content: Body,
  operationId,
  components,
  className = 'prose',
}: GuideProps) => {
  const resolve = (id?: string) => {
    const key = id ?? operationId;
    const operation = key ? catalog.operations.find((op) => op.id === key) : catalog.operations[0];
    if (!operation && !key) return undefined;
    if (!operation) throw Error('Unknown MDX operation ID: ' + key);
    return operation;
  };
  const Endpoint = ({ id }: { id?: string }) => {
    const op = resolve(id);
    if (!op) return null;
    return (
      <Link className="endpoint" href={op.url}>
        <Method method={op.method} />
        <code>{op.path}</code>
        <ArrowUpRight size={16} />
      </Link>
    );
  };
  const Embedded = ({ id }: { id?: string }) => {
    const op = resolve(id);
    if (!op) return null;
    return (
      <div className="embedded">
        <h2 className="sr-only">{op.title}</h2>
        <Endpoint id={id} />
        <OperationRequest op={op}>
          <Playground />
        </OperationRequest>
      </div>
    );
  };
  const ApiIntro = () => <Description>{catalog.description}</Description>;
  return (
    <div className={className} lang={language} dir={language ? 'auto' : undefined}>
      <Body
        components={{
          a: ({ href = '', ...props }) => <a href={documentLink(prefix, href)} {...props} />,
          Endpoint,
          Playground: Embedded,
          ApiIntro,
          QuickTry: ({ id }: { id?: string }) => {
            if (process.env.GRANTHA_DEMO !== 'true') return id ? <Embedded id={id} /> : null;
            const ids = ['getUser', 'listUsers', 'createUser', 'testWebhook', 'listWebhooks'];
            const operations = ids.flatMap((key) =>
              catalog.operations.filter((op) => op.id === key)
            );
            if (id && !operations.some((op) => op.id === id)) return <Embedded id={id} />;
            return <QuickTry operations={operations} initial={id} />;
          },
          DemoLinks: ({ title = 'Explore the sandbox' }: { title?: string }) => (
            <DemoLinks prefix={prefix} title={title} />
          ),
          Demo: DemoHelp,
          ...components,
        }}
      />
    </div>
  );
};
