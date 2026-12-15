// tabs-content.tsx
// UI: tab panel content

'use client';
import React, { useEffect, useRef } from 'react';
import { cn, useMergeRefs } from '../../utils';
import { useTabsContext } from './hooks';
import type { TabsContentProps } from './types';

const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ value, className, children, forceMount = false, ...props }, ref) => {
    const { activeTab, autoFocus, id, variant } = useTabsContext();
    const panelRef = useRef<HTMLDivElement>(null);
    const isActive = activeTab === value;

    // Auto-focus the panel when it becomes active
    useEffect(() => {
      if (isActive && autoFocus && panelRef.current) {
        const timer = setTimeout(() => {
          panelRef.current?.focus({ preventScroll: true });
        }, 0);
        return () => clearTimeout(timer);
      }
    }, [isActive, autoFocus]);

    const setRefs = useMergeRefs(panelRef, ref);

    return (
      <div
        ref={setRefs}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${encodeURIComponent(value)}`}
        id={`${id}-panel-${encodeURIComponent(value)}`}
        tabIndex={isActive ? 0 : undefined}
        data-state={isActive ? 'active' : 'inactive'}
        hidden={!isActive}
        className={cn('min-w-0', variant === 'default' && 'mt-4', className)}
        {...props}
      >
        {(isActive || forceMount) && children}
      </div>
    );
  }
);

TabsContent.displayName = 'Tabs.Content';

export default TabsContent;
