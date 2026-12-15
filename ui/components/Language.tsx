'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Texts } from '@/Types/documentation.types';
import { english, translate } from '@/lib/languages';

const Prefix = createContext('');
export const usePrefix = () => useContext(Prefix);
const Language = createContext(english);

export const LanguageProvider = ({
  messages,
  prefix = '',
  children,
}: {
  messages: Texts;
  prefix?: string;
  children: ReactNode;
}) => {
  const text = useMemo(() => translate(messages), [messages]);
  return (
    <Prefix.Provider value={prefix}>
      <Language.Provider value={text}>{children}</Language.Provider>
    </Prefix.Provider>
  );
};

export const useText = () => useContext(Language);
