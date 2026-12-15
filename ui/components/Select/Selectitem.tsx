'use client';

import { Check } from 'lucide-react';
import { clsx } from 'clsx';
import { useSelect } from './Select';
import type { SelectItemProps } from './types';

export const SelectItem = ({
  index,
  value: itemValue,
  label,
  description,
  className,
  lang,
  dir,
  disabled = false,
}: SelectItemProps) => {
  const { value, onValueChange, id, active, setActive } = useSelect();
  const isSelected = value === itemValue;
  const handleSelect = () => {
    if (disabled) return;
    onValueChange(itemValue);
  };
  return (
    <div
      id={id + '-' + index}
      role="option"
      aria-selected={isSelected}
      aria-disabled={disabled || undefined}
      data-disabled={disabled}
      data-active={active === index}
      onPointerMove={(event) => {
        if (!disabled && event.pointerType === 'mouse') setActive(index);
      }}
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => {
        event.stopPropagation();
        handleSelect();
      }}
      className={clsx(
        'vayuOption relative flex select-none items-center rounded-control',
        className
      )}
    >
      <span className="vayuOptionMark">{isSelected && <Check size={15} aria-hidden="true" />}</span>
      <span lang={lang} dir={dir ?? 'auto'}>
        {label}
      </span>
      {description && <small>{description}</small>}
    </div>
  );
};
SelectItem.displayName = 'Select.Item';
