'use client';

import { createContext, useContext, useState, useId } from 'react';
import type { TextAreaContextValue, TextAreaRootProps } from './types';

const TextAreaContext = createContext<TextAreaContextValue | undefined>(undefined);

export const useTextAreaContext = () => {
  const context = useContext(TextAreaContext);
  if (!context) throw new Error('TextArea.Input requires a TextArea parent');
  return context;
};

const TextAreaRoot = ({
  children,
  size = 'md',
  validationState = 'default',
  disabled = false,
  errorTextId,
}: TextAreaRootProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const inputId = useId();
  return (
    <TextAreaContext.Provider
      value={{
        isFocused,
        setIsFocused,
        validationState,
        size,
        disabled,
        inputId,
        errorTextId,
      }}
    >
      {children}
    </TextAreaContext.Provider>
  );
};

export default TextAreaRoot;
