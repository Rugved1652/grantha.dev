'use client';

import { useRef, type KeyboardEvent } from 'react';
import { ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';
import { useSelect } from './Select';
import type { SelectTriggerProps } from './types';
import { useMergeRefs } from '../../utils/use-merge-refs';

export const SelectTrigger = ({
  placeholder,
  className,
  icon,
  ref,
  ...props
}: SelectTriggerProps) => {
  const {
    open,
    setOpen,
    id,
    value,
    options,
    label,
    variant,
    triggerRef,
    active,
    setActive,
    onValueChange,
  } = useSelect();
  const localTriggerRef = useMergeRefs(triggerRef, ref);
  const search = useRef({ value: '', time: 0 });
  const selected = options.find((item) => item.value === value);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const { key } = event;
    if (key === 'Tab') {
      if (open) setOpen(false);
      return;
    }
    if (key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      if (!open) setOpen(true);
      else if (options[active] && !options[active].disabled) onValueChange(options[active].value);
      return;
    }
    const down = key === 'ArrowDown',
      up = key === 'ArrowUp';
    const first = key === 'Home',
      last = key === 'End';
    const typing = key.length === 1 && !event.nativeEvent.isComposing;
    if (!up && !down && !first && !last && !typing) return;
    event.preventDefault();
    event.stopPropagation();
    const now = Date.now();
    const prefix = typing
      ? ((now - search.current.time < 650 ? search.current.value : '') + key).toLocaleLowerCase()
      : '';
    search.current = { value: prefix, time: now };
    if (!open) setOpen(true);
    const start = first
      ? -1
      : last
        ? 0
        : open
          ? active
          : options.findIndex((item) => item.value === value);
    for (let step = 1; step <= options.length; step++) {
      const next = (start + (up || last ? -step : step) + options.length) % options.length;
      const item = options[next];
      if (!item.disabled && (!prefix || item.label.toLocaleLowerCase().startsWith(prefix))) {
        setActive(next);
        return;
      }
    }
  };
  return (
    <button
      type="button"
      {...props}
      ref={localTriggerRef}
      role="combobox"
      aria-expanded={open}
      aria-label={label}
      aria-haspopup="listbox"
      aria-controls={open ? id : undefined}
      aria-activedescendant={open && options[active] ? id + '-' + active : undefined}
      data-variant={variant}
      className={clsx('vayuSelect', className)}
      onClick={() => setOpen(!open)}
      onKeyDown={handleKeyDown}
    >
      {icon}
      <span className="vayuSelectValue" lang={selected?.lang} dir={selected?.dir ?? 'auto'}>
        {selected?.label ?? placeholder ?? String(value)}
      </span>
      <ChevronDown aria-hidden="true" size={14} />
    </button>
  );
};
SelectTrigger.displayName = 'Select.Trigger';
