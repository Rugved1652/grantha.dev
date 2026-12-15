import { inputMessage } from '@/lib/languages';
import { useText } from '@/ui/components/Language';
import { useEffect, useRef, useState } from 'react';
import { send, timeoutMs } from '@/api/services/send';
import { canSend } from '@/lib/playground-policy';
import { prepare } from '@/lib/request';
import type { Operation } from '@/Types/openapi.types';
import type { Draft, Result, Timing } from '@/Types/sandbox.types';

const historyLimit = 20;
export const useSandbox = (operation: Operation) => {
  const t = useText();
  const current = useRef<AbortController | null>(null);
  const [result, setResult] = useState<Result>();
  const [history, setHistory] = useState<Timing[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(
    () => () => {
      current.current?.abort();
      current.current = null;
    },
    []
  );
  const run = async (draft: Draft) => {
    if (current.current || !canSend(operation.method)) return;
    const controller = new AbortController();
    current.current = controller;
    const timer = setTimeout(() => controller.abort('timeout'), timeoutMs);
    setError('');
    setResult(undefined);
    setBusy(true);
    try {
      const request = prepare(operation, draft, location.origin);
      const response = await send(request, controller.signal);
      if (controller !== current.current) return;
      const { duration, headersTime, bytes, status } = response;
      setResult(response);
      setHistory((previous) =>
        [
          { id: (previous[0]?.id ?? 0) + 1, duration, headersTime, bytes, status },
          ...previous,
        ].slice(0, historyLimit)
      );
    } catch (caught) {
      if (controller !== current.current) return;
      const message = inputMessage(caught, t);
      setError(
        controller.signal.aborted
          ? controller.signal.reason === 'timeout'
            ? t('Request timed out after 30 seconds.')
            : t('Request canceled.')
          : caught instanceof TypeError
            ? t('The request failed. Check the server URL, headers, CORS settings, and redirects.')
            : message
      );
    } finally {
      clearTimeout(timer);
      if (controller === current.current) {
        setBusy(false);
        current.current = null;
      }
    }
  };
  const reset = () => {
    current.current?.abort();
    current.current = null;
    setBusy(false);
    setError('');
    setResult(undefined);
    setHistory([]);
  };
  return { run, result, history, error, busy, reset, cancel: () => current.current?.abort() };
};
