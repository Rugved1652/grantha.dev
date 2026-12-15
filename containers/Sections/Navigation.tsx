'use client';
import { Collapsible } from '@/ui/components/Collapsible';
import { Button } from '@/ui/components/Button';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { Fragment, useRef, useState, useEffect } from 'react';
import {
  Box,
  Braces,
  ChevronDown,
  Download,
  Menu,
  MessageSquare,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { Search } from '@/containers/Modals/Search';
import { Method } from '@/ui/components/Method';
import type { Entry, NavigationEndpoint } from '@/Types/openapi.types';
import { navigation, site } from '@/grantha.config';
import { docsNavbar } from '@/lib/navigation';

import type { AuthTarget } from '@/lib/authorization';
import { Authorize } from '@/containers/Modals/Authorize';

import type { EditionMenu } from '@/Types/documentation.types';
import { useText } from '@/ui/components/Language';
import { EditionPicker, VersionNotice } from './EditionPicker';
import { TopicIcon } from '@/ui/components/TopicIcon';

interface NavigationProps {
  menu: EditionMenu;
  targets: AuthTarget[];
  brand: string;
  version: string;
  guides: Entry[];
  overview: Entry;
  resources: Entry[];
  endpoints: NavigationEndpoint[];
}

const current = (url: string, path: string) => (url === path ? 'page' : undefined);
const Group = ({
  name,
  items,
  path,
  initial,
}: {
  name: string;
  items: NavigationEndpoint[];
  path: string;
  initial: boolean;
}) => {
  const active = items.some((item) => item.url === path);

  return (
    <Collapsible className="group" defaultOpen={initial || active}>
      <Collapsible.Trigger>
        <TopicIcon name={items[0]?.icon ?? name} label={name} fallback={Box} />
        {items[0]?.groupLabel ?? name}
        <ChevronDown size={15} />
      </Collapsible.Trigger>
      <Collapsible.Content>
        {items.map((item) => (
          <Link key={item.url} aria-current={current(item.url, path)} href={item.url}>
            <span className={item.deprecated ? 'deprecated' : ''}>{item.title}</span>
            <Method method={item.method} />
          </Link>
        ))}
      </Collapsible.Content>
    </Collapsible>
  );
};

const Contents = ({
  menu,
  version,
  guides,
  resources,
  endpoints,
  path,
}: Omit<NavigationProps, 'brand' | 'targets' | 'overview'> & { path: string }) => {
  const t = useText();
  const firstExample =
    site.sampleGuides[0] && menu.prefix + site.guides + '/' + site.sampleGuides[0];
  const groups = Object.groupBy(endpoints, (endpoint) => endpoint.group);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = nav.current?.querySelector('[aria-current]');
    if (!el || !nav.current) return;
    const picker = nav.current.querySelector('.editionPicker');
    const bounds = el.getBoundingClientRect();
    if (
      bounds.bottom > window.innerHeight ||
      bounds.top < (picker?.getBoundingClientRect().bottom ?? 0)
    )
      el.scrollIntoView({ block: 'center' });
  }, [path]);
  return (
    <nav ref={nav} className="docsNav" aria-label={t('Documentation')}>
      <EditionPicker menu={menu} path={path} />
      {!!guides.length && (
        <>
          {guides[0].url !== firstExample && <h2>{t('Getting started')}</h2>}
          {guides.map((item) => (
            <Fragment key={item.url}>
              {item.url === firstExample && <h2>{t('Example guides')}</h2>}
              <Link aria-current={current(item.url, path)} href={item.url}>
                <TopicIcon name={item.icon ?? item.title} label={item.iconLabel ?? item.title} />
                {item.title}
              </Link>
            </Fragment>
          ))}
        </>
      )}
      <h2>{t('Developer resources')}</h2>
      {resources.map((item) => (
        <Link key={item.url} aria-current={current(item.url, path)} href={item.url}>
          <TopicIcon name={item.icon ?? item.title} label={item.title} />
          {item.title}
        </Link>
      ))}
      {endpoints.length > 0 && (
        <h2>
          {t('API Reference')}{' '}
          <span>
            {version.match(/^\d/) ? 'v' : ''}
            {version}
          </span>
        </h2>
      )}
      {Object.entries(groups).map(([name, items], i) => (
        <Group key={name} name={name} items={items ?? []} path={path} initial={i === 0} />
      ))}
      {site.feedback && (
        <a className="feedbackLink" href={site.feedback}>
          <MessageSquare size={15} aria-hidden="true" /> {t('Give feedback')}
        </a>
      )}
    </nav>
  );
};

export const Navigation = ({
  brand,
  version,
  guides,
  resources,
  endpoints,
  overview,
  targets,
  menu,
}: NavigationProps) => {
  const t = useText();
  const path = usePathname().replace(/\/$/, '') || '/';
  const drawer = useRef<HTMLDialogElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  if ((site.customHome && path === '/') || site.standalonePages.includes(path)) return null;
  const relative = path.slice(menu.prefix.length) || '/';
  const home = (!site.customHome && menu.prefix) || '/';
  const guide = relative === site.guides || relative.startsWith(site.guides + '/');
  const links = docsNavbar(navigation.docs, menu.prefix, path, guides, resources);
  const samples = guides.filter((item) =>
    site.sampleGuides.includes(item.url.slice(menu.prefix.length + site.guides.length + 1))
  );
  const visibleGuides = !guide && samples.length ? samples : guides;
  const props = { version, guides: visibleGuides, resources, endpoints, path, menu };
  const tabs = links.map(({ label, href, active }) => (
    <Link key={href} aria-current={active ? 'page' : undefined} href={href}>
      {t(label)}
    </Link>
  ));
  const download = (
    <a className="download" href={menu.prefix + site.download} download="openapi.json">
      <Download size={15} />
      OpenAPI
    </a>
  );
  return (
    <>
      <header className="top">
        <div>
          <Button
            variant="plain"
            className="menu"
            aria-label={t('Open navigation')}
            onClick={() => {
              setDrawerOpen(true);
              drawer.current?.showModal();
            }}
          >
            <Menu size={20} />
          </Button>
          <Link className="brand" href={home} aria-current={current(home, path)}>
            <span />
            <strong title={brand}>{brand}</strong>
          </Link>
          {tabs.length > 0 && <nav aria-label={t('Main')}>{tabs}</nav>}
          <Search
            indexUrl={menu.prefix + site.search}
            entries={[...guides, overview, ...endpoints, ...resources]}
          />
          {download}
          {targets.length > 0 && <Authorize targets={targets} />}
          <Button
            variant="plain"
            className="theme"
            title={t('Switch theme')}
            aria-label={t('Switch theme')}
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            <Sun size={18} />
            <Moon size={18} />
          </Button>
        </div>
      </header>
      <VersionNotice menu={menu} path={path} />
      {path === home && (menu.versions.length > 1 || menu.locales.length > 1) && (
        <div className="homeEditions" role="region" aria-label={t('Documentation settings')}>
          <EditionPicker menu={menu} path={path} />
        </div>
      )}
      {path !== home && (
        <aside className="sidebar">
          <Contents {...props} key={path} />
        </aside>
      )}
      <dialog
        ref={drawer}
        className="drawer"
        aria-label={t('Documentation navigation')}
        onClose={() => setDrawerOpen(false)}
        onClick={(event) => {
          if (
            event.target === event.currentTarget ||
            (event.target instanceof Element && event.target.closest('a'))
          )
            drawer.current?.close();
        }}
      >
        <div>
          <div className="drawerTitle">
            <Braces size={18} />
            {t('Documentation')}
            <Button
              variant="plain"
              aria-label={t('Close navigation')}
              onClick={() => drawer.current?.close()}
            >
              <X size={18} />
            </Button>
          </div>
          {drawerOpen && tabs.length > 0 && (
            <nav className="drawerTabs" aria-label={t('Main')}>
              {tabs}
            </nav>
          )}
          {drawerOpen && <Contents {...props} key={path} />}
          {download}
        </div>
      </dialog>
    </>
  );
};
