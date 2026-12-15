'use client';

// Adapted from Vayu UI Select.Root. Grantha uses synchronous single choices
// so the selected label is available in server-rendered HTML before hydration.
import { createContext, useContext, useState, useRef, useEffect, useId, useCallback } from 'react';
import type { SelectContextValue, SelectRootProps, SingleValue } from './types';

export const SelectContext = createContext<SelectContextValue | undefined>(undefined);
export const useSelect = () => {
  const context = useContext(SelectContext);
  if (!context) throw new Error('Select compound components must be used within Select.Root');
  return context;
};

export const SelectRoot = ({
  children,
  value,
  options,
  onValueChange,
  label,
  variant = 'field',
}: SelectRootProps) => {
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  const [active, setActive] = useState(-1);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const open = Boolean(portal);

  const focusInput = useCallback(() => {
    triggerRef.current?.focus({ preventScroll: true });
  }, []);
  const setOpen = useCallback(
    (show: boolean) => {
      if (!show) {
        setPortal(null);
        return;
      }
      // A body portal is inert when its trigger lives inside a modal dialog.
      const trigger = triggerRef.current;
      if (!trigger || trigger.disabled) return;
      setPortal(trigger.closest<HTMLDialogElement>('dialog[open]') ?? document.body);
      const current = options.findIndex((item) => item.value === value && !item.disabled);
      setActive(current < 0 ? options.findIndex((item) => !item.disabled) : current);
    },
    [options, value]
  );

  const handleValueChange = (newValue: SingleValue) => {
    setOpen(false);
    focusInput();
    if (newValue !== value) onValueChange(newValue);
  };

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      const target = event.target;
      if (
        target instanceof Node &&
        !triggerRef.current?.contains(target) &&
        !contentRef.current?.contains(target)
      )
        setPortal(null);
    };
    // The listbox is portalled and can remain visible after its trigger
    // scrolls out of a clipped drawer, a dialog or the page.
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry && !entry.isIntersecting) setPortal(null);
    });
    if (triggerRef.current) visibility.observe(triggerRef.current);
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside, true);
    return () => {
      visibility.disconnect();
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside, true);
    };
  }, [open]);

  return (
    <SelectContext.Provider
      value={{
        id,
        open,
        setOpen,
        active,
        setActive,
        portal,
        triggerRef,
        contentRef,
        options,
        value,
        label,
        variant,
        focusInput,
        onValueChange: handleValueChange,
      }}
    >
      {children}
    </SelectContext.Provider>
  );
};
SelectRoot.displayName = 'Select.Root';
