import Link from 'next/link';
import { ArrowRight, ArrowUpRight, CodeXml, Terminal } from 'lucide-react';
import { Copy } from '@/ui/components/Copy';
import { Method } from '@/ui/components/Method';
import { Stack } from '@/ui/components/Stack';
import type { Catalog } from '@/Types/openapi.types';
import { installCommand, productPages, site, sourceHref } from '@/grantha.config';
import { GitHubMark } from './GitHubMark';
import { HeroLettering } from './HeroLettering';
import { License } from './License';
import { ProductFooter } from './ProductFooter';
import { ProductHeader } from './ProductHeader';
import { LiveDemo } from './LiveDemo';
import { ScenarioArt } from './ScenarioArt';
import { Workflow } from './Workflow';

const scenarios = [
  {
    id: 'listUsers',
    title: 'Explore a response',
    description: 'Set a page size, search the JSON tree and compare request times.',
  },
  {
    id: 'createUser',
    title: 'Send a JSON body',
    description: 'Edit an invitation, preview the payload and copy the matching cURL command.',
  },
  {
    id: 'listWebhooks',
    title: 'Try authentication',
    description: 'Use grantha_demo as a bearer token or API key to list webhook destinations.',
  },
];

export const OpenSource = () => (
  <section className="sourceBand" id="open-source" aria-labelledby="source-title">
    <svg viewBox="0 0 1440 360" aria-hidden="true" preserveAspectRatio="none">
      <path d="M-70 78C92 31 29 343 232 300C435 257 174 -31 120 145C67 319 377 286 391 402M1036 -52C1058 181 1324 -54 1353 153C1379 340 1083 346 1140 181C1197 16 1406 400 1521 232" />
    </svg>
    <div className="productWidth">
      {!site.repository && (
        <div className="repositoryNotice">
          <GitHubMark /> GitHub repository coming soon
        </div>
      )}
      <h2 id="source-title">Your docs, in your repo.</h2>
      <p>
        The MIT-licensed starter includes the Next.js source, a working sandbox and editable{' '}
        <Link href="/guides/writing-mdx">MDX examples</Link>. Deploy it on your own domain or{' '}
        <Link href={productPages.pricing + '#cloud'}>join the Cloud waitlist</Link>.
      </p>
      <div className="sourceActions">
        {site.repository ? (
          <a href={site.repository}>
            <GitHubMark /> View on GitHub
          </a>
        ) : (
          <Link href="/guides/quickstart">
            <Terminal size={17} aria-hidden="true" /> Create your docs
          </Link>
        )}
        <Link href="/guides/deployment">
          Deployment guide <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  </section>
);

interface HeroProps {
  title: string;
  highlight: string;
  description: string;
  action: string;
  href: string;
}

export const productComponents = ({ operations }: Catalog, license: string) => {
  const demo = process.env.GRANTHA_DEMO === 'true';
  const requests = operations.filter(
    ({ id, method }) =>
      demo &&
      ((method === 'GET' && ['getUser', 'getTeam', 'getProject'].includes(id)) ||
        (method === 'POST' && id === 'testWebhook'))
  );
  const ProductHero = ({ title, highlight, description, action, href }: HeroProps) => (
    <section className="productHero">
      <HeroLettering />
      <div className="productWidth">
        <div className="productCopy">
          <div className="productBadges">
            <a href={sourceHref}>
              <CodeXml size={16} aria-hidden="true" /> Open Source
            </a>
            <License text={license} />
          </div>
          <h1>
            {title}{' '}
            <span>
              {highlight}
              <svg viewBox="0 0 230 14" aria-hidden="true">
                <path d="M3 10C69 0 167 -1 226 7Q230 9 226 11C155 6 75 6 5 14Q0 14 3 10Z" />
              </svg>
            </span>
            .
          </h1>
          <p>{description}</p>
          <div className="productActions">
            <Link href={href}>
              {action} <ArrowRight size={17} />
            </Link>
            <Copy
              value={installCommand}
              text={installCommand}
              keepText
              label={`Copy install command ${installCommand}`}
            />
          </div>
        </div>
        <div className="demoStage" id="live-demo">
          {requests.length ? <LiveDemo operations={requests} /> : <Stack />}
        </div>
      </div>
    </section>
  );
  const Gallery = () => (
    <section className="productGallery">
      <div className="productWidth">
        <div className="sectionHeading">
          <div>
            <span className="sectionLabel">API playground</span>
            <h2>Try a request</h2>
          </div>
          <Link href={site.reference}>
            Browse all endpoints <ArrowRight size={16} />
          </Link>
        </div>
        <div className="scenarioGrid">
          {scenarios.map(({ id, title, description }, index) => {
            const op = demo ? operations.find((item) => item.id === id) : operations[index];
            if (!op) return null;
            return (
              <Link href={op.url} key={op.id}>
                <ScenarioArt id={id} />
                <div className="scenarioText">
                  <h3>
                    {demo ? title : op.title} <ArrowUpRight size={19} />
                  </h3>
                  <p>{demo ? description : op.description}</p>
                  <div>
                    <Method method={op.method} />
                    <code>{op.path}</code>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
  return { ProductHeader, ProductHero, Workflow, Gallery, OpenSource, ProductFooter };
};
