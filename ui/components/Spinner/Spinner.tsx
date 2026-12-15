// Spinner.tsx
// Composition: UI + wiring

import { cn } from '../../utils';
import type { SpinnerProps, SpinnerSize } from './types';

// ============================================================================
// Size Configuration
// ============================================================================

const sizeClasses: Record<SpinnerSize, string> = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
};

// ============================================================================
// Component
// ============================================================================

/**
 * Displays a loading indicator with a screen-reader label and reduced motion.
 *
 * @example
 * ```tsx
 * <Spinner size="md" aria-label="Loading content" />
 * ```
 */
export const Spinner = ({
  className,
  size = 'md',
  'aria-label': ariaLabel = 'Loading',
  ...props
}: SpinnerProps) => {
  return (
    <span
      data-vayu="spinner"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={ariaLabel}
      className={cn(
        'inline-block rounded-full border-solid border-2 border-brand border-t-transparent',
        'animate-spin motion-reduce:animate-none',
        sizeClasses[size],
        className
      )}
      {...props}
    >
      <span className="sr-only">{ariaLabel}</span>
    </span>
  );
};
