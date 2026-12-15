// content.tsx
// UI: presentational

'use client';
import { forwardRef } from 'react';
import { useCollapsible } from './Collapsible';
import type { CollapsibleContentProps } from './types';

const CollapsibleContent = forwardRef<HTMLDivElement, CollapsibleContentProps>(
  ({ children, ...props }, ref) => {
    const { isOpen, contentId, triggerId } = useCollapsible();

    return (
      <div
        ref={ref}
        id={contentId}
        role="group"
        aria-labelledby={triggerId}
        hidden={!isOpen}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CollapsibleContent.displayName = 'Collapsible.Content';

export { CollapsibleContent };
