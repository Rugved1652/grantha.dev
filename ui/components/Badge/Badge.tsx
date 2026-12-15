// badge.tsx
// Composition: UI + logic
import { forwardRef } from 'react';
import { cn } from '../../utils';

import type { BadgeProps, BadgeVariant, BadgeSize } from './types';

// ============================================================================
// Styles Configuration (Theme Aware)
// ============================================================================

const variants: Record<BadgeVariant, string> = {
  // Brand color for primary actions and emphasis
  brand: cn('bg-brand text-brand-content'),

  // Muted for de-emphasized UI elements
  muted: cn('bg-muted text-muted-content', 'border border-border'),

  // Warning for caution states
  warning: cn('bg-warning text-warning-content'),

  // Success for positive states
  success: cn('bg-success text-success-content'),

  // Destructive for error/delete actions
  destructive: cn('bg-destructive text-destructive-content'),

  // Info for informational states
  info: cn('bg-info text-info-content'),
};

const sizes: Record<BadgeSize, string> = {
  // h-6 (24px) is the WCAG 2.2 minimum target size
  compact: 'text-xs px-1.5',
  sm: 'text-[10px] h-6 px-2.5 min-w-[24px]',
  md: 'text-xs h-7 px-3 min-w-[28px]',
  lg: 'text-sm h-8 px-4 min-w-[32px]',
};

// ============================================================================
// Component
// ============================================================================

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'brand', size = 'md', children, ...props }, ref) => (
    <span
      ref={ref}
      data-vayu="badge"
      data-variant={variant}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 font-primary font-medium rounded-full transition-colors duration-150',
        sizes[size],
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
);
Badge.displayName = 'Badge';
