import type { MDXContent } from 'mdx/types';

export interface GuideHeading {
  id: string;
  content: string;
  depth: number;
}

export interface DocumentMetadata {
  title: string;
  icon?: string;
  iconLabel?: string;
  language?: string;
  description: string;
  headings: GuideHeading[];
  text: string;
}

export interface DocumentModule {
  default: MDXContent;
  grantha: DocumentMetadata;
}
