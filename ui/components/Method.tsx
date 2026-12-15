import { Badge, type BadgeVariant } from './Badge';

const variants: Record<string, BadgeVariant> = {
  GET: 'success',
  POST: 'info',
  PATCH: 'warning',
  PUT: 'warning',
  DELETE: 'destructive',
};

export const Method = ({ method }: { method: string }) => (
  <Badge
    className="method"
    size="compact"
    variant={Object.hasOwn(variants, method) ? variants[method] : 'brand'}
    data-method={method}
  >
    {method}
  </Badge>
);
