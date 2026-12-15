'use client';

import { useEffect, useRef, useState } from 'react';

const feedbackMs = 1800;

const write = async (value: string, container: HTMLElement) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  // Local HTTP previews can lack the asynchronous clipboard API.
  const field = document.createElement('textarea');
  field.value = value;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
  const focused = document.activeElement;
  container.append(field);
  try {
    field.select();
    if (!document.execCommand('copy')) throw Error('Copy unavailable.');
  } finally {
    field.remove();
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  }
};

// Vayu's clipboard hook with modal-safe fallback, per-value feedback and cleanup.
export const useCopyToClipboard = (label: string, value?: string) => {
  const [feedback, setFeedback] = useState<{ label: string; value?: string; error?: Error }>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(0);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      latest.current++;
    },
    []
  );
  const copy = async (text: string | undefined, container: HTMLElement = document.body) => {
    const attempt = ++latest.current;
    let error: Error | undefined;
    try {
      if (text === undefined) throw Error('Missing copy source.');
      await write(text, container);
    } catch (reason) {
      error = reason instanceof Error ? reason : Error('Copy unavailable.');
    }
    if (attempt !== latest.current) return;
    clearTimeout(timer.current);
    setFeedback({ label, value, error });
    timer.current = setTimeout(() => setFeedback(undefined), feedbackMs);
  };
  const current = feedback?.label === label && feedback.value === value ? feedback : undefined;
  return { copy, copied: !!current && !current.error, error: current?.error };
};
