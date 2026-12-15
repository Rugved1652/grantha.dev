// input.tsx
// UI: Textarea input with resize, size, and focus states

'use client';

import React, { forwardRef } from 'react';
import { cn } from '../../utils';
import { useTextAreaContext } from './TextArea';
import type { TextAreaInputProps } from './types';
import {
  inputBaseStyles,
  inputSizeStyles,
  inputTextStyles,
  inputBorderStyles,
  inputDisabledMutedStyles,
} from '../../utils/input-styles';

const getResizeClass = (resize: TextAreaInputProps['resize']) => {
  switch (resize) {
    case 'none':
      return 'resize-none';
    case 'vertical':
      return 'resize-y';
    case 'horizontal':
      return 'resize-x';
    case 'both':
      return 'resize';
    default:
      return 'resize-y';
  }
};

export const TextAreaInput = forwardRef<HTMLTextAreaElement, TextAreaInputProps>(
  (
    {
      resize = 'vertical',
      rows = 4,
      value,
      onChange,
      onFocus,
      onBlur,
      className,
      'aria-describedby': ariaDescribedBy,
      ...restProps
    },
    ref
  ) => {
    const { isFocused, setIsFocused, validationState, size, disabled, inputId, errorTextId } =
      useTextAreaContext();

    const isFilled = value !== undefined && value !== '';
    const showBrand = isFocused || isFilled;

    const combinedClasses = cn(
      inputBaseStyles,
      inputSizeStyles[size],
      inputTextStyles,
      getResizeClass(resize),
      'rounded-control',

      validationState === 'default'
        ? [showBrand ? 'border-brand' : 'border-field hover:border-brand']
        : inputBorderStyles[validationState],
      disabled && inputDisabledMutedStyles,
      className
    );

    const hasError = validationState === 'error';
    const describedBy =
      [hasError && errorTextId, ariaDescribedBy].filter(Boolean).join(' ') || undefined;

    const isRequired = restProps.required === true;

    return (
      <textarea
        data-vayu="text-area"
        ref={ref}
        id={inputId}
        className={combinedClasses}
        rows={rows}
        value={value}
        onChange={onChange}
        onFocus={(e) => {
          setIsFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setIsFocused(false);
          onBlur?.(e);
        }}
        disabled={disabled}
        aria-invalid={hasError}
        aria-describedby={describedBy}
        aria-errormessage={hasError ? errorTextId : undefined}
        aria-required={isRequired}
        aria-disabled={disabled}
        {...restProps}
      />
    );
  }
);

TextAreaInput.displayName = 'TextArea.Input';
