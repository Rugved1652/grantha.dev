import type { ReactNode, RefObject, ComponentPropsWithRef } from 'react';

export type SingleValue = string | number;
export interface OptionData<T extends SingleValue = SingleValue> {
  value: T;
  label: string;
  disabled?: boolean;
  description?: string;
  lang?: string;
  dir?: 'rtl' | 'ltr' | 'auto';
}

export type SelectVariant = 'field' | 'compact' | 'inline' | 'edition' | 'demo';
export interface SelectRootProps {
  children: ReactNode;
  label: string;
  value: SingleValue;
  options: readonly OptionData[];
  onValueChange: (value: SingleValue) => void;
  variant?: SelectVariant;
}
export interface SelectContextValue extends Omit<SelectRootProps, 'children'> {
  id: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  portal: HTMLElement | null;
  triggerRef: RefObject<HTMLButtonElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  active: number;
  setActive: (index: number) => void;
  focusInput: () => void;
}
export type SelectTriggerProps = Pick<
  ComponentPropsWithRef<'button'>,
  | 'id'
  | 'title'
  | 'ref'
  | 'onBlur'
  | 'className'
  | 'disabled'
  | 'aria-invalid'
  | 'aria-describedby'
  | 'aria-required'
> & {
  placeholder?: string;
  icon?: ReactNode;
};
export interface SelectContentProps {
  children: ReactNode;
  className?: string;
}
export interface SelectItemProps extends OptionData {
  index: number;
  className?: string;
}
