// types.ts
// Types

import type { ComponentPropsWithoutRef } from 'react';

export type BadgeVariant = 'brand' | 'muted' | 'warning' | 'success' | 'destructive' | 'info';

export type BadgeSize = 'compact' | 'sm' | 'md' | 'lg';

export interface BadgeProps extends ComponentPropsWithoutRef<'span'> {
  variant?: BadgeVariant;
  size?: BadgeSize;
}
