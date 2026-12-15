import type { MDXComponents } from 'mdx/types';
import { Badge } from '@/ui/components/Badge';
import { GuideTabs, Note, Tab } from '@/ui/components/GuideBlocks';
import { Details } from '@/ui/components/GuideInteractions';
import { GuideCode } from '@/ui/components/GuideCode';

const components: MDXComponents = { pre: GuideCode, Note, Badge, Details, Tabs: GuideTabs, Tab };

export const useMDXComponents = (): MDXComponents => components;
