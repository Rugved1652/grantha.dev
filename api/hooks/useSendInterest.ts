'use client';

import { useState } from 'react';
import { QueryClient, useMutation } from '@tanstack/react-query';
import { sendInterest } from '../services/interestService';

export const useSendInterest = () => {
  // The marketing form owns its write. Do not cache contact details across pages
  // or queue a private request while the browser is offline.
  const [client] = useState(() => new QueryClient());
  return useMutation(
    {
      mutationFn: sendInterest,
      mutationKey: ['grantha', 'inbox'],
      networkMode: 'always',
      retry: false,
      gcTime: 0,
    },
    client
  );
};
