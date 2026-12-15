// trigger.tsx
// UI: presentational

'use client';
import { forwardRef } from 'react';
import { Button } from '../Button';
import { useCollapsible } from './Collapsible';
import type { CollapsibleTriggerProps } from './types';

const CollapsibleTrigger = forwardRef<HTMLButtonElement, CollapsibleTriggerProps>(
  ({ children, showText = 'Show more', hideText = 'Show less', ...props }, ref) => {
    const { isOpen, toggle, contentId, triggerId } = useCollapsible();

    return (
      <Button
        variant="plain"
        ref={ref}
        id={triggerId}
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={toggle}
        {...props}
      >
        {children ?? (isOpen ? hideText : showText)}
      </Button>
    );
  }
);

CollapsibleTrigger.displayName = 'Collapsible.Trigger';

export { CollapsibleTrigger };
