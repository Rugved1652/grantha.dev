import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Box, Braces, Terminal, ListFilter } from 'lucide-react';
import type { Catalog } from '@/Types/openapi.types';
import { brandFor, site } from '@/grantha.config';
import { docsFor } from '@/lib/docs';
import { documentLink } from '@/lib/routes';
import type { Edition } from '@/Types/documentation.types';
import type { Translate } from '@/lib/languages';
import { TopicIcon } from '@/ui/components/TopicIcon';
import { Description } from '@/ui/components/Description';
import { Stack } from '@/ui/components/Stack';

interface HeroProps {
  title?: string;
  description?: string;
  eyebrow?: string;
  primary?: string;
  primaryHref?: string;
  secondary?: string;
  secondaryHref?: string;
  illustration?: boolean;
}

interface SectionProps {
  title?: string;
  limit?: number;
}

export const landingComponents = (catalog: Catalog, edition: Edition, t: Translate) => {
  const { guides } = docsFor(edition);
  const link = (url: string) => documentLink(edition.prefix, url);
  const { operations, version } = catalog;
  const brand = brandFor(catalog.title);
  const first = operations[0]?.url ?? site.reference;
  const [before, after] = t('Build with {brand}').split('{brand}');
  const Hero = ({
    title,
    description,
    eyebrow = 'Developer documentation',
    primary = 'Get started',
    primaryHref = guides[0]?.url ?? site.guides,
    secondary = 'API reference',
    secondaryHref = first,
    illustration = true,
  }: HeroProps) => (
    <section className="hero">
      <div className="heroCopy">
        <div className="eyebrow">
          <Terminal size={17} />
          {t(eyebrow)}
          {version && (
            <span>
              {/^\d/.test(version) ? 'v' : ''}
              {version}
            </span>
          )}
        </div>
        <h1>
          {title || (
            <>
              {before}
              <em>{brand}</em>
              {after}
            </>
          )}
        </h1>
        <Description>
          {description ??
            (catalog.description ||
              t(
                'Explore the {title} endpoints, try requests, and inspect responses in your browser.',
                { title: catalog.title }
              ))}
        </Description>
        <div className="heroActions">
          {primary && (
            <Link href={link(primaryHref)}>
              {t(primary)}
              <ArrowRight size={17} />
            </Link>
          )}
          {secondary && (
            <Link href={link(secondaryHref)}>
              <Braces size={17} />
              {t(secondary)}
            </Link>
          )}
        </div>
      </div>
      {illustration && <Stack />}
    </section>
  );
  const GuideLinks = ({ title = 'Guides', limit = 4 }: SectionProps) =>
    guides.length > 0 && limit > 0 ? (
      <section className="homeGuides">
        <h2>{t(title)}</h2>
        <div>
          {guides.slice(0, limit).map((guide) => (
            <Link href={guide.url} key={guide.url}>
              <span>
                <TopicIcon
                  name={guide.icon ?? guide.title}
                  label={guide.iconLabel ?? guide.title}
                  size={20}
                />
              </span>
              <ArrowUpRight size={17} />
              <h3>{guide.title}</h3>
              <p>{guide.description}</p>
            </Link>
          ))}
        </div>
      </section>
    ) : null;
  const Resources = ({ title = 'Explore the API', limit }: SectionProps) => {
    if (!operations.length) return null;
    const groups = Object.entries(Object.groupBy(operations, (op) => op.group));
    return (
      <section className="homeResources">
        <h2>{t(title)}</h2>
        <div>
          {groups.slice(0, limit).map(
            ([name, items]) =>
              items && (
                <Link href={items[0].url} key={name}>
                  <TopicIcon name={items[0].icon ?? name} label={name} fallback={Box} size={18} />
                  <h3>{items[0].groupLabel ?? name}</h3>
                  <span>
                    {items.length} {t(items.length === 1 ? 'endpoint' : 'endpoints')}
                  </span>
                  <ArrowRight size={16} />
                  {Object.hasOwn(catalog.tags, name) && catalog.tags[name] && (
                    <p>{catalog.tags[name]}</p>
                  )}
                </Link>
              )
          )}
          <Link href={link(site.reference)} className="allEndpoints">
            <ListFilter size={18} />
            <h3>{t('All endpoints')}</h3>
            <span>{t('{count} total', { count: operations.length })}</span>
            <ArrowRight size={16} />
            <p>{t('Filter the full reference by method, name, or path.')}</p>
          </Link>
        </div>
      </section>
    );
  };
  return { Hero, GuideLinks, Resources };
};
