// input.tsx
// UI: presentational

'use client';

import React, { forwardRef } from 'react';
import { cn } from '../../utils';
import { useTextInput } from './TextInput';
import type { InputProps } from './types';

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', leftIcon, rightIcon, type: typeOverride, ...props }, ref) => {
    const {
      inputId,
      value,
      setValue,
      inputType,
      isDisabled,
      isReadOnly,
      isRequired,
      validationState,
    } = useTextInput();

    const resolvedType = typeOverride ?? inputType;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setValue(e.target.value);
    };

    return (
      <>
        {leftIcon && <span className="text-muted-content shrink-0">{leftIcon}</span>}
        <input
          data-vayu="text-input"
          ref={ref}
          id={inputId}
          type={resolvedType}
          value={value}
          onChange={handleChange}
          disabled={isDisabled}
          readOnly={isReadOnly}
          required={isRequired}
          aria-invalid={validationState === 'error'}
          aria-required={isRequired}
          className={cn(
            'min-w-0 flex-1 bg-transparent font-secondary',
            'text-surface-content',
            'placeholder:text-muted-content',
            'disabled:cursor-not-allowed',
            'focus-visible:ring-0',
            className
          )}
          {...props}
        />
        {rightIcon && <span className="text-muted-content shrink-0">{rightIcon}</span>}
      </>
    );
  }
);

Input.displayName = 'TextInput.Input';

export { Input };
