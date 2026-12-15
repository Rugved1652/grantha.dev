'use client';

import { ArrowUpRight } from 'lucide-react';
import type { DocLink } from '@/Types/openapi.types';
import { documentLink } from '@/lib/routes';
import { usePrefix, useText } from './Language';

export const DocsLink = ({
  link,
  label = 'External documentation',
}: {
  link?: DocLink;
  label?: string;
}) => {
  const prefix = usePrefix();
  const t = useText();
  if (!link) return null;
  return (
    <a className="docsLink" href={documentLink(prefix, link.url)} rel="noreferrer">
      {link.description || t(label)}
      <ArrowUpRight size={14} aria-hidden="true" />
    </a>
  );
};
