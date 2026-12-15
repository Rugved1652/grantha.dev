// AlertTitle.tsx
// UI: presentational
import { forwardRef } from 'react';
import { cn } from '../../utils';

export const AlertTitle = forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <strong
        ref={ref}
        className={cn('block font-primary font-semibold mb-1', className)}
        {...props}
      >
        {children}
      </strong>
    );
  }
);
AlertTitle.displayName = 'Alert.Title';
