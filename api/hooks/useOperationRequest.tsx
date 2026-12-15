'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { inputMessage, type Translate } from '@/lib/languages';
import { useText } from '@/ui/components/Language';
import { authorizedDraft, scopeFor } from '@/lib/authorization';
import { initialDraft, prepare, serverUrl } from '@/lib/request';
import { snippet } from '@/lib/snippets';
import { useAuthorization } from './useAuthorization';
import type { Draft } from '@/Types/sandbox.types';
import type { Operation } from '@/Types/openapi.types';

import { useOrigin } from './useOrigin';

const preview = (op: Operation, draft: Draft, origin: string, t: Translate) => {
  if (!origin) return {};
  try {
    const request = prepare(op, { ...draft, secrets: {} }, origin, true);
    return { request, curl: snippet(request, 'cURL') };
  } catch (error) {
    return { error: inputMessage(error, t) };
  }
};

const useDraft = (op: Operation) => {
  const t = useText();
  const [local, setDraft] = useState(() => initialDraft(op));
  const origin = useOrigin();
  const address = serverUrl(op.servers[local.server], local);
  const { vault } = useAuthorization();
  const { request: draft, shared } = authorizedDraft(op, local, scopeFor(address, origin), vault);
  const prepared = useMemo(
    () => preview(op, { ...local, auth: draft.auth }, origin, t),
    [op, local, draft.auth, origin, t]
  );
  const update = (changes: Partial<Draft>) => setDraft((previous) => ({ ...previous, ...changes }));
  const resetDraft = () => setDraft(initialDraft(op));
  const selectBody = (content: number, example = 0) => {
    const media = op.body?.content[content];
    if (!media) return;
    update({
      content,
      example,
      body: media.examples[example]?.value ?? media.example,
      files: {},
      parts: {},
    });
  };
  const secured = Boolean(op.auth[draft.auth]?.length);
  return {
    op,
    draft,
    overrides: local.secrets,
    shared,
    origin,
    address,
    ...prepared,
    secured,
    update,
    resetDraft,
    selectBody,
  };
};

const Context = createContext<ReturnType<typeof useDraft> | null>(null);

export const OperationRequest = ({ op, children }: { op: Operation; children: ReactNode }) => {
  const state = useDraft(op);
  return <Context.Provider value={state}>{children}</Context.Provider>;
};

export const useOperationRequest = () => {
  const state = useContext(Context);
  if (!state) throw Error('Wrap the reference and playground with OperationRequest.');
  return state;
};

// Reference controls only receive the editable payload, parameter values and the redacted preview.
export const useReferenceRequest = () => {
  const { op, draft, selectBody, curl, error, secured } = useOperationRequest();
  return {
    media: op.body?.content,
    content: draft.content,
    example: draft.example,
    body: draft.body,
    parts: draft.parts,
    fields: draft.fields,
    selectBody,
    curl,
    error,
    secured,
  };
};
