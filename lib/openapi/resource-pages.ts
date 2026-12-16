import type { Operation } from '@/Types/openapi.types';
import type {
  Mcp,
  ResourceDetail,
  ResourceEntry,
  ResourceGroup,
  ResourceSection,
  Sdk,
  SocketChannel,
} from '@/Types/resources.types';
import { site } from '@/grantha.config';
import { slugify } from './values';

const languageBadges = new Map([
  ['typescript', 'TS'],
  ['javascript', 'JS'],
  ['python', 'PY'],
  ['go', 'GO'],
  ['ruby', 'RB'],
  ['java', 'JAVA'],
  ['swift', 'SWIFT'],
  ['rust', 'RS'],
]);

const groups = {
  clients: ['sdks', 'SDK'],
  samples: ['sdks', 'CODE'],
  channels: ['websockets', 'WS'],
  tools: ['mcp', 'TOOL'],
  resources: ['mcp', 'READ'],
  prompts: ['mcp', 'PROMPT'],
} as const;

// Use the untranslated identifier for links. Keep an independent identity for
// switching versions when two names have the same slug or change order.
export const resourceDetails = (
  sdks: Sdk[],
  mcp: Mcp | undefined,
  channels: SocketChannel[],
  operations: Operation[],
  prefix: string
) => {
  const result: ResourceDetail[] = [];
  const paths = new Set<string>();
  const occurrences = new Map<string, number>();
  const add = (
    section: ResourceSection,
    index: number,
    identifier: string,
    title: string,
    description: string,
    badge?: string,
    slug?: string
  ) => {
    const [kind, label] = groups[section];
    const parent = kind === 'mcp' || section === 'samples' ? [kind, section] : [kind];
    const base = slug || slugify(identifier) || section;
    const root = prefix + site.reference + '/' + parent.join('/') + '/';
    let segment = base;
    for (let n = 2; paths.has(root + segment); n++) segment = base + '-' + n;
    paths.add(root + segment);
    const identity = section + '/' + identifier;
    const occurrence = (occurrences.get(identity) ?? 0) + 1;
    occurrences.set(identity, occurrence);
    result.push({
      kind,
      section,
      index,
      identifier,
      title,
      description,
      badge: badge || label,
      key: identity + '/' + occurrence,
      segments: [...parent, segment],
      url: root + encodeURIComponent(segment),
    });
  };
  sdks.forEach((sdk, i) => {
    const language = languageBadges.get(sdk.language.toLowerCase());
    add('clients', i, sdk.name, sdk.name, sdk.description, language);
  });
  operations.forEach((op, i) => {
    if (op.samples.length) add('samples', i, op.id, op.title, op.description, op.method, op.slug);
  });
  if (mcp) {
    for (const group of ['tools', 'resources', 'prompts'] as const)
      mcp[group].forEach((item, i) =>
        add(group, i, item.name, item.title || item.name, item.description)
      );
  }
  channels.forEach((channel, i) =>
    add('channels', i, channel.name, channel.title, channel.description)
  );
  return result;
};

export const resourceGroups = (
  pages: ResourceEntry[],
  details: ResourceDetail[]
): ResourceGroup[] =>
  pages.map((page) => ({
    ...page,
    children: details
      .filter((item) => item.kind === page.kind)
      .map(({ title, description, section, badge, url }) => ({
        section,
        title,
        description,
        badge,
        url,
        icon: page.icon,
      })),
  }));

export const detailAt = (details: ResourceDetail[], slugs: string[]) =>
  details.find(
    ({ segments }) =>
      segments.length === slugs.length &&
      segments.every((part, i) => part === slugs[i] || encodeURIComponent(part) === slugs[i])
  );
