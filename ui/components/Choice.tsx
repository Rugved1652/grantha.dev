'use client';

import {
  Select,
  type OptionData,
  type SelectTriggerProps,
  type SelectVariant,
  type SingleValue,
} from './Select';

interface ChoiceProps<T extends SingleValue> extends SelectTriggerProps {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly OptionData<T>[];
  variant?: SelectVariant;
}

export const Choice = <T extends SingleValue>({
  label,
  value,
  onChange,
  options,
  variant,
  ...trigger
}: ChoiceProps<T>) => (
  <Select.Root
    label={label}
    value={value}
    options={options}
    variant={variant}
    onValueChange={(next) => {
      const item = options.find((option) => option.value === next);
      if (item && !item.disabled) onChange(item.value);
    }}
  >
    <Select.Trigger {...trigger} />
    <Select.Content>
      {options.map((item, index) => (
        <Select.Item key={index} index={index} {...item} />
      ))}
    </Select.Content>
  </Select.Root>
);

export const choices = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value }));
export const indexed = <T,>(items: readonly T[], label: (item: T) => string) =>
  items.map((item, value) => ({ label: label(item), value }));
