'use client';

import { TextInput } from './TextInput';
import type { InputProps, TextInputRootProps } from './types';

type TextFieldProps = Omit<TextInputRootProps, 'children' | 'inputType'> & InputProps;

export const TextField = ({
  value,
  defaultValue,
  onChange,
  required,
  readOnly,
  disabled,
  validationState,
  type,
  ...props
}: TextFieldProps) => (
  <TextInput
    value={value}
    defaultValue={defaultValue}
    onChange={onChange}
    required={required}
    readOnly={readOnly}
    disabled={disabled}
    validationState={validationState}
    inputType={type}
  >
    <TextInput.Input {...props} />
  </TextInput>
);
