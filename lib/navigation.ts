import type { NavigationEndpoint } from '@/Types/openapi.types';
import type { ResourceGroup, ResourceSection } from '@/Types/resources.types';
import { site } from '@/grantha.config';
import type { Translate } from './languages';
import { documentLink } from './routes';

interface Item {
  url: string;
}
interface Link {
  label: string;
  href: string;
}
const resources = new Set(['/sdks', '/mcp', '/specification', '/websockets']);

const topics = {
  channels: ['Channels', 'Radio'],
  tools: ['Tools', 'Wrench'],
  resources: ['Resources', 'Database'],
  prompts: ['Prompts', 'MessageSquareText'],
  clients: ['Clients', 'Boxes'],
  samples: ['Code examples', 'CodeXml'],
} satisfies Record<ResourceSection, [string, string]>;

export interface ReferenceTopic {
  name: string;
  icon: string;
  items: { title: string; url: string; badge: string; deprecated?: boolean }[];
}

interface ReferenceSection {
  title: string;
  url: string;
  groups: ReferenceTopic[];
}

// The explorer is a separate view of the document. Only published operations
// and extension entries belong to the reference tree for this edition.
export const referenceSections = (
  endpoints: NavigationEndpoint[],
  pages: ResourceGroup[],
  prefix: string,
  t: Translate
): ReferenceSection[] => {
  const sections: ReferenceSection[] = [];
  if (endpoints.length) {
    const tags = Object.groupBy(endpoints, (item) => item.group);
    sections.push({
      title: t('API Reference'),
      url: prefix + site.reference,
      groups: Object.values(tags)
        .filter((items) => items !== undefined)
        .map((items) => {
          const first = items[0];
          return {
            name: first.groupLabel ?? first.group,
            icon: first.icon ?? first.group,
            items: items.map(({ title, url, method, deprecated }) => ({
              title,
              url,
              badge: method,
              deprecated,
            })),
          };
        }),
    });
  }
  for (const page of pages) {
    if (page.kind === 'specification') continue;
    const groups = Object.groupBy(page.children, (item) => item.section);
    sections.push({
      title: page.title,
      url: page.url,
      groups: Object.values(groups).map((items) => {
        const [label, icon] = topics[items[0].section];
        return { name: t(label), icon, items };
      }),
    });
  }
  return sections;
};

export const docsNavbar = (
  links: readonly Link[],
  prefix: string,
  path: string,
  guides: Item[],
  available: Item[]
) => {
  const relative = path.slice(prefix.length) || '/';
  const entries = links.flatMap(({ label, href: target }) => {
    const input = target.trim();
    if (!label.trim() || !input || /^(?:javascript|data):/i.test(input)) return [];
    const base = input.split(/[?#]/)[0];
    const route = base.startsWith('/') && base !== '/' ? base.replace(/\/+$/, '') : base;
    const href = route + input.slice(base.length);
    if (resources.has(route) && !available.some((item) => item.url === prefix + route)) return [];
    if (route === site.guides && !guides.length) return [];
    // The Guides tab opens the first available article. A specific guide href
    // can also be configured and stays scoped to the current edition.
    const url = href === site.guides ? guides[0].url : documentLink(prefix, href);
    if (route.startsWith(site.guides + '/') && !guides.some((item) => item.url === prefix + route))
      return [];
    const active = Boolean(route) && (relative === route || relative.startsWith(route + '/'));
    return [{ label, href: url, route, active }];
  });
  // Nested custom tabs take precedence over their parent section.
  const resource = entries.find(
    (entry) => resources.has(entry.route) && relative.startsWith(site.reference + entry.route + '/')
  );
  const current =
    resource ??
    entries.filter((link) => link.active).sort((a, b) => b.route.length - a.route.length)[0] ??
    (resources.has(relative) && relative !== '/specification'
      ? entries.find((item) => item.route === site.reference)
      : undefined);
  return entries.map(({ label, href }, index) => ({
    label,
    href,
    active: entries[index] === current,
  }));
};
