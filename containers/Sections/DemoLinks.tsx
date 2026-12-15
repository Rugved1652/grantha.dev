import '@/app/demo-links.css';
import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpen,
  CodeXml,
  GitBranch,
  Languages,
  Plug,
  Radio,
  Webhook,
} from 'lucide-react';
import { settings } from '@/lib/settings';
import { translator } from '@/lib/language-files';
import { documentLink } from '@/lib/routes';

// Only the bundled example guarantees a working receiver, socket and MCP server.
// Do not direct readers of an imported API to the Grantha example.
export const DemoLinks = async ({ prefix, title }: { prefix: string; title: string }) => {
  if (!settings.demo) return null;
  const edition = settings.editions.find((item) => item.prefix === prefix) ?? settings.base;
  const { locale, version } = edition;
  const t = await translator(edition);
  const otherVersion = version.id === 'v2' ? 'v1' : 'v2';
  const language = settings.locales.find((item) => item.code !== locale.code);
  const links = [
    {
      icon: Webhook,
      label: 'Webhooks',
      detail: 'Send an event and inspect the receipt.',
      href: '/reference/test-webhook',
    },
    {
      icon: Radio,
      label: 'WebSockets',
      detail: 'Subscribe to a live event stream.',
      href: '/websockets',
    },
    { icon: Plug, label: 'MCP tools', detail: 'Call a tool or read a resource.', href: '/mcp' },
    { icon: CodeXml, label: 'SDKs', detail: 'Copy a working client example.', href: '/sdks' },
    {
      icon: GitBranch,
      label: 'Versioned guides',
      detail: 'Read the {version} event guide.',
      href: '/' + locale.code + '/' + otherVersion + '/guides/events',
    },
    language
      ? {
          icon: Languages,
          label: 'Languages',
          detail: 'Open the API reference in {language}.',
          href: '/' + language.code + '/' + version.id + '/reference',
        }
      : {
          icon: BookOpen,
          label: 'Guides',
          detail: 'Learn how authentication works.',
          href: '/guides/authentication',
        },
  ];
  return (
    <section className="demoLinks">
      <h2>{t(title)}</h2>
      <div>
        {links.map(({ icon: Icon, label, detail, href }) => (
          <Link key={href} href={documentLink(prefix, href)}>
            <Icon size={21} aria-hidden="true" />
            <span>
              <strong>{t(label)}</strong>
              {t(detail, { version: otherVersion, language: language?.label ?? '' })}
            </span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
};
