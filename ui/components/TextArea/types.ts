import type { ReactNode, TextareaHTMLAttributes } from 'react';
import type { InputSize, ValidationState } from '../../utils/input-styles';

export interface TextAreaContextValue {
  isFocused: boolean;
  setIsFocused: (focused: boolean) => void;
  validationState: ValidationState;
  size: InputSize;
  disabled: boolean;
  inputId: string;
  errorTextId?: string;
}

export interface TextAreaRootProps {
  children: ReactNode;
  size?: InputSize;
  validationState?: ValidationState;
  disabled?: boolean;
  errorTextId?: string;
}

export interface TextAreaInputProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'size'
> {
  resize?: 'none' | 'vertical' | 'horizontal' | 'both';
}
