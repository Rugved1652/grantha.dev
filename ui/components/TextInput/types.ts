import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { ValidationState } from '../../utils/input-styles';

export type InputType = 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'search';

export interface TextInputContextValue {
  inputId: string;
  value: string;
  inputType: InputType;
  setValue: (value: string) => void;
  validationState: ValidationState;
  isDisabled: boolean;
  isReadOnly: boolean;
  isRequired: boolean;
}

export interface TextInputRootProps {
  children: ReactNode;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  inputType?: InputType;
  validationState?: ValidationState;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
}

export interface InputProps extends Omit<
  ComponentPropsWithRef<'input'>,
  'value' | 'onChange' | 'type' | 'defaultValue' | 'size' | 'required' | 'readOnly' | 'disabled'
> {
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  type?: InputType;
}
