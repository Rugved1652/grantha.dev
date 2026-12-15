'use client';

import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import Tabs from './Tab';
import { Collapsible } from './Collapsible';

export interface GuideTabProps {
  title: string;
  children: ReactNode;
}

export const TabGroup = ({ label, items }: { label: string; items: GuideTabProps[] }) => (
  <Tabs className="guideTabs" defaultValue={items[0].title}>
    <Tabs.List aria-label={label}>
      {items.map(({ title }) => (
        <Tabs.Trigger value={title} key={title}>
          {title}
        </Tabs.Trigger>
      ))}
    </Tabs.List>
    {items.map(({ title, children }) => (
      <Tabs.Content value={title} key={title} forceMount>
        {children}
      </Tabs.Content>
    ))}
  </Tabs>
);

interface DetailsProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export const Details = ({ title, defaultOpen, children }: DetailsProps) => (
  <Collapsible defaultOpen={defaultOpen} className="guideDetails">
    <Collapsible.Trigger>
      {title}
      <ChevronDown size={16} aria-hidden="true" />
    </Collapsible.Trigger>
    <Collapsible.Content>{children}</Collapsible.Content>
  </Collapsible>
);
