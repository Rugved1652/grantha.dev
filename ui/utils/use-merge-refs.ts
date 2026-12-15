'use client';

import { useCallback, type Ref, type RefCallback } from 'react';

// Vayu components pair an internal DOM ref with a forwarded ref. Support the
// cleanup callbacks introduced in React 19 as well as the older null callback.
const attach = <T>(ref: Ref<T> | undefined, node: T | null) => {
  if (typeof ref === 'function') {
    const cleanup = ref(node);
    return (
      cleanup ??
      (() => {
        ref(null);
      })
    );
  }
  if (ref) ref.current = node;
  return () => {
    if (ref) ref.current = null;
  };
};

export const useMergeRefs = <T>(
  first: Ref<T> | undefined,
  second: Ref<T> | undefined
): RefCallback<T> =>
  useCallback(
    (node) => {
      const detachFirst = attach(first, node);
      const detachSecond = attach(second, node);
      return () => {
        detachFirst();
        detachSecond();
      };
    },
    [first, second]
  );
