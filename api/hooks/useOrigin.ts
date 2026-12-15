'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const getOrigin = () => location.origin;
const serverOrigin = () => '';
export const useOrigin = () => useSyncExternalStore(subscribe, getOrigin, serverOrigin);
