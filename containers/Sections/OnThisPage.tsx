'use client';

import { useText } from '@/ui/components/Language';
import { useEffect, useState } from 'react';
import { List } from 'lucide-react';
import type { GuideHeading } from '@/Types/content.types';

export const OnThisPage = ({ headings }: { headings: GuideHeading[] }) => {
  const t = useText();
  const [active, setActive] = useState(headings[0]?.id);
  useEffect(() => {
    const items = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((item) => item !== null);
    const update = () => {
      const atEnd =
        window.scrollY > 0 &&
        Math.ceil(window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight;
      const current = atEnd
        ? items.at(-1)
        : items.findLast((item) => item.getBoundingClientRect().top <= 110);
      setActive(current?.id ?? items[0]?.id);
    };
    update();
    document.addEventListener('scroll', update, { passive: true });
    return () => document.removeEventListener('scroll', update);
  }, [headings]);
  return (
    <nav className="toc" aria-label={t('On this page')}>
      <div>
        <List size={15} />
        {t('On this page')}
      </div>
      {headings.map((heading) => (
        <a
          key={heading.id}
          data-depth={heading.depth}
          href={'#' + heading.id}
          aria-current={heading.id === active ? 'location' : undefined}
        >
          {heading.content}
        </a>
      ))}
    </nav>
  );
};
