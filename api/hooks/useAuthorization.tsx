'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Vault } from '@/lib/authorization';

interface Authorization {
  vault: Vault;
  replace: (credentials: Vault) => void;
}

const Context = createContext<Authorization | null>(null);

export const AuthorizationProvider = ({ children }: { children: ReactNode }) => {
  const [vault, replace] = useState<Vault>(() => new Map());
  return <Context.Provider value={{ vault, replace }}>{children}</Context.Provider>;
};

export const useAuthorization = () => {
  const context = useContext(Context);
  if (!context) throw Error('Wrap the documentation in AuthorizationProvider.');
  return context;
};
