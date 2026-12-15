'use client';
import { useText } from '@/ui/components/Language';
import { Button } from '@/ui/components/Button';

import { Check, Copy as CopyIcon, Link2, TriangleAlert } from 'lucide-react';
import type { RefObject } from 'react';
import { useCopyToClipboard } from '@/ui/hooks/useCopyToClipboard';

interface CopyProps {
  value?: string;
  label: string;
  text?: string;
  link?: boolean;
  disabled?: boolean;
  hint?: string;
  keepText?: boolean;
  source?: RefObject<HTMLElement | null>;
}

export const Copy = ({ value, label, text, link, disabled, hint, keepText, source }: CopyProps) => {
  const t = useText();
  const { copy, copied, error } = useCopyToClipboard(label, value);
  const state = copied ? 'copied' : error ? 'failed' : 'idle';
  const handleCopy = (event: React.MouseEvent<HTMLButtonElement>) => {
    const content = source
      ? (source.current?.textContent ?? undefined)
      : (value ?? (link ? location.href : undefined));
    void copy(content, event.currentTarget.closest('dialog') ?? document.body);
  };
  const Icon =
    state === 'copied' ? Check : state === 'failed' ? TriangleAlert : link ? Link2 : CopyIcon;
  const title = t(state === 'idle' ? label : state === 'copied' ? 'Copied' : 'Copy failed');
  return (
    <Button
      variant="plain"
      type="button"
      className={'copy ' + state}
      aria-label={keepText && text && state !== 'idle' ? title + ' ' + text : title}
      disabled={disabled}
      title={state === 'idle' && hint ? t(hint) : title}
      aria-live="polite"
      onClick={handleCopy}
    >
      <Icon size={15} />
      {text && <span>{keepText ? text : state === 'idle' ? t(text) : title}</span>}
    </Button>
  );
};
