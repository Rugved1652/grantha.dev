// content.tsx
// UI: Portal-based dropdown with positioning

'use client';

import { useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { useSelect } from './Select';
import type { SelectContentProps } from './types';

export const SelectContent = ({ children, className }: SelectContentProps) => {
  const { open, triggerRef, contentRef, active, id, label, portal, variant } = useSelect();

  useLayoutEffect(() => {
    if (!open || !triggerRef.current || !contentRef.current) return;

    const trigger = triggerRef.current;
    const content = contentRef.current;

    const updatePosition = () => {
      if (!trigger || !content) return;
      const rect = trigger.getBoundingClientRect();
      const edge = 8;
      const width = Math.min(window.innerWidth - edge * 2, Math.max(rect.width, 184));
      content.toggleAttribute(
        'data-panel',
        Boolean(trigger.closest('.playground, .expanded, .demoRequest'))
      );
      const rtl = getComputedStyle(trigger).direction === 'rtl';
      content.style.minWidth = width + 'px';
      const left = rtl ? rect.right - content.offsetWidth : rect.left;
      const spaceBelow = window.innerHeight - rect.bottom - edge;
      const spaceAbove = rect.top - edge;
      const flip = spaceBelow < content.scrollHeight + 6 && spaceAbove > spaceBelow;
      content.style.maxHeight =
        Math.max(32, Math.min(296, (flip ? spaceAbove : spaceBelow) - 6)) + 'px';
      const top = flip ? rect.top - content.offsetHeight - 6 : rect.bottom + 6;
      content.style.top = Math.max(edge, top) + 'px';
      content.style.left =
        Math.max(edge, Math.min(left, window.innerWidth - edge - content.offsetWidth)) + 'px';
    };

    updatePosition();

    const handleScroll = (event: Event) => {
      if (content.contains(event.target as Node)) return;
      requestAnimationFrame(updatePosition);
    };

    const resizeObserver = new ResizeObserver(() => requestAnimationFrame(updatePosition));
    resizeObserver.observe(trigger);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [open, triggerRef, contentRef]);

  useLayoutEffect(() => {
    if (!open || active < 0) return;
    const panel = contentRef.current;
    const current = panel?.querySelector<HTMLElement>('[data-active="true"]');
    if (panel && current) {
      const start = current.offsetTop;
      const end = start + current.offsetHeight;
      if (start < panel.scrollTop) panel.scrollTop = start - 4;
      else if (end > panel.scrollTop + panel.clientHeight)
        panel.scrollTop = end - panel.clientHeight + 4;
    }
  }, [open, active, contentRef]);

  if (!portal) return null;
  return createPortal(
    <div role="region" aria-label={label}>
      <div
        ref={contentRef}
        role="listbox"
        id={id}
        aria-label={label}
        data-variant={variant}
        className={clsx(
          'vayuSelectContent fixed z-50 overflow-y-auto rounded-overlay border border-border bg-elevated shadow-elevated',
          className
        )}
      >
        {children}
      </div>
    </div>,
    portal
  );
};

SelectContent.displayName = 'Select.Content';
