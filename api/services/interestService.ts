import type { Interest } from '@/utils/validations/interestSchema';

const timeoutMs = 15000;
const failure =
  'We couldn’t confirm your submission. Your entries are still here. Please try again.';
const errorMessages: Record<number, string> = {
  400: 'Check the fields and try again.',
  403: 'Reload this page at Grantha.dev to submit the form.',
  413: 'Shorten your message and try again.',
  429: 'Too many submissions. Please try again in 10 minutes.',
  503: 'Our inbox is temporarily unavailable. Please try again later.',
};

export const sendInterest = async (input: Interest): Promise<void> => {
  const response = await fetch('/api/requests', {
    method: 'POST',
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(timeoutMs),
    redirect: 'error',
  }).catch(() => null);
  if (!response?.ok) throw Error((response && errorMessages[response.status]) || failure);
  const result: unknown = await response.json().catch(() => null);
  if (!result || typeof result !== 'object' || !('ok' in result) || result.ok !== true)
    throw Error(failure);
};
