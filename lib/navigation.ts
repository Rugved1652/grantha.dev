import { site } from '@/grantha.config';
import { documentLink } from './routes';

interface Item {
  url: string;
}
interface Link {
  label: string;
  href: string;
}
const resources = new Set(['/sdks', '/mcp', '/specification', '/websockets']);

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
  const current =
    entries.filter((link) => link.active).sort((a, b) => b.route.length - a.route.length)[0] ??
    (resources.has(relative) ? entries.find((item) => item.route === site.reference) : undefined);
  return entries.map(({ label, href }, index) => ({
    label,
    href,
    active: entries[index] === current,
  }));
};
