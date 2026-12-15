'use client';

import { createContext, useCallback, useContext, useId, useState } from 'react';
import type { TextInputRootProps, TextInputContextValue } from './types';
import { Input } from './Input';

const TextInputContext = createContext<TextInputContextValue | undefined>(undefined);

export const useTextInput = () => {
  const context = useContext(TextInputContext);
  if (!context) throw new Error('TextInput.Input requires a TextInput parent');
  return context;
};

// Existing labels, search bars and password groups provide the field layout.
const TextInputRoot = ({
  children,
  value: controlledValue,
  defaultValue = '',
  onChange,
  inputType = 'text',
  validationState = 'default',
  disabled = false,
  readOnly = false,
  required = false,
}: TextInputRootProps) => {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const inputId = useId();
  const isControlled = controlledValue !== undefined;
  const value = controlledValue ?? uncontrolledValue;
  const setValue = useCallback(
    (newValue: string) => {
      if (!isControlled) setUncontrolledValue(newValue);
      onChange?.(newValue);
    },
    [isControlled, onChange]
  );

  return (
    <TextInputContext.Provider
      value={{
        inputId,
        value,
        inputType,
        setValue,
        validationState,
        isDisabled: disabled,
        isReadOnly: readOnly,
        isRequired: required,
      }}
    >
      {children}
    </TextInputContext.Provider>
  );
};

export const TextInput = Object.assign(TextInputRoot, { Input });
