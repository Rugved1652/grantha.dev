'use client';
import { Collapsible } from '@/ui/components/Collapsible';
import { Button } from '@/ui/components/Button';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { useRef, useState, useEffect } from 'react';
import {
  ArrowRight,
  Box,
  Braces,
  ChevronDown,
  Download,
  FileJson,
  Menu,
  MessageSquare,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { Search } from '@/containers/Modals/Search';
import { Method } from '@/ui/components/Method';
import type { ResourceGroup } from '@/Types/resources.types';
import type { Entry, NavigationEndpoint } from '@/Types/openapi.types';
import { navigation, site } from '@/grantha.config';
import { docsNavbar, referenceSections, type ReferenceTopic } from '@/lib/navigation';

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
  sourceTitle: string;
  version: string;
  guides: (Entry & { parentUrl?: string; indexUrl?: string })[];
  overview: Entry;
  resources: ResourceGroup[];
  endpoints: NavigationEndpoint[];
}

const current = (url: string, path: string) => (url === path ? 'page' : undefined);
const Group = ({ topic, path }: { topic: ReferenceTopic; path: string }) => {
  const { name, icon, items } = topic;
  const active = items.some((item) => item.url === path);
  return (
    <Collapsible className="group" defaultOpen={active}>
      <Collapsible.Trigger>
        <TopicIcon name={icon} label={name} fallback={Box} />
        {name}
        <ChevronDown size={15} />
      </Collapsible.Trigger>
      <Collapsible.Content>
        {items.map((item) => (
          <Link key={item.url} aria-current={current(item.url, path)} href={item.url}>
            <span className={item.deprecated ? 'deprecated' : undefined}>{item.title}</span>
            <Method method={item.badge} />
          </Link>
        ))}
      </Collapsible.Content>
    </Collapsible>
  );
};

const Contents = ({
  menu,
  sourceTitle,
  version,
  guides,
  resources,
  endpoints,
  path,
}: Omit<NavigationProps, 'brand' | 'targets' | 'overview'> & { path: string }) => {
  const t = useText();
  const primary = guides.filter((guide) => !guide.parentUrl);
  const activeGuide = guides.find((guide) => guide.url === path || guide.indexUrl === path);
  const sections = referenceSections(endpoints, resources, menu.prefix, t);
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
      {!!primary.length && (
        <>
          <h2>{t('Getting started')}</h2>
          {primary.map((item) => (
            <Link
              key={item.url}
              aria-current={
                item === activeGuide
                  ? 'page'
                  : item.url === activeGuide?.parentUrl
                    ? 'location'
                    : undefined
              }
              href={item.url}
            >
              <TopicIcon name={item.icon ?? item.title} label={item.iconLabel ?? item.title} />
              {item.title}
            </Link>
          ))}
        </>
      )}
      {sections.length > 0 && (
        <div className="referenceSet" role="group" aria-label={sourceTitle}>
          <div className="referenceSource">
            <FileJson size={16} aria-hidden="true" />
            <strong>{sourceTitle}</strong>
            <span dir="ltr">
              {version.match(/^\d/) ? 'v' : ''}
              {version}
            </span>
          </div>
          {sections.map((section) => (
            <div className="referenceSection" key={section.url}>
              <h2>
                <Link href={section.url} aria-current={current(section.url, path)}>
                  {section.title}
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </h2>
              {section.groups.map((topic) => (
                <Group key={topic.items[0].url} topic={topic} path={path} />
              ))}
            </div>
          ))}
        </div>
      )}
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
  sourceTitle,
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
  const home = (!site.customHome && menu.prefix) || '/';
  const links = docsNavbar(navigation.docs, menu.prefix, path, guides, resources);
  const props = { sourceTitle, version, guides, resources, endpoints, path, menu };
  const sample = path.startsWith(menu.prefix + '/specification/');
  const explorer = path === menu.prefix + '/specification' || sample;
  const tabs = links.map(({ label, href, active }) => (
    <Link key={href} aria-current={active ? 'page' : undefined} href={href}>
      {t(label)}
    </Link>
  ));
  const download = (
    <a
      className="download"
      href={menu.prefix + site.download}
      download="openapi.json"
      title={t('Download OpenAPI JSON')}
    >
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
            entries={[
              ...guides,
              overview,
              ...endpoints,
              ...resources,
              ...resources.flatMap((page) =>
                page.children.map((entry) => ({
                  ...entry,
                  title: entry.title + ' · ' + page.title,
                }))
              ),
            ]}
          />
          {!sample && download}
          {!explorer && targets.length > 0 && <Authorize targets={targets} />}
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
      {!sample && <VersionNotice menu={menu} path={path} />}
      {path === home && (menu.versions.length > 1 || menu.locales.length > 1) && (
        <div className="homeEditions" role="region" aria-label={t('Documentation settings')}>
          <EditionPicker menu={menu} path={path} />
        </div>
      )}
      {path !== home && !explorer && (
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
          <div className="drawerBody">
            {drawerOpen && tabs.length > 0 && (
              <nav className="drawerTabs" aria-label={t('Main')}>
                {tabs}
              </nav>
            )}
            {drawerOpen && !explorer && <Contents {...props} key={path} />}
            {!sample && download}
          </div>
        </div>
      </dialog>
    </>
  );
};
