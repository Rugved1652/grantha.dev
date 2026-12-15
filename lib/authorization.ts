import type { Credential, Operation, Server } from '@/Types/openapi.types';
import type { Draft } from '@/Types/sandbox.types';

export interface AuthTarget {
  server: Server;
  schemes: Credential[];
}

export type Vault = ReadonlyMap<string, string>;

export const supportedCredential = (item: Credential) =>
  ['apiKey', 'basic', 'bearer', 'oauth2', 'openIdConnect'].includes(item.scheme) &&
  ['header', 'query'].includes(item.location);

export const authTargets = (operations: Operation[]) => {
  const grouped = new Map<string, AuthTarget>();
  for (const op of operations) {
    const schemes = op.auth.flat().filter(supportedCredential);
    if (!schemes.length) continue;
    for (const server of op.servers) {
      const key = JSON.stringify([server.template, server.variables]);
      const target = grouped.get(key) ?? { server, schemes: [] as Credential[] };
      for (const scheme of schemes) {
        if (!target.schemes.some((item) => item.id === scheme.id)) target.schemes.push(scheme);
      }
      grouped.set(key, target);
    }
  }
  return [...grouped.values()];
};

export const scopeFor = (server: string, origin: string) => {
  if (!origin) return '';
  try {
    const url = new URL(server, origin);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return '';
    url.hash = '';
    return url.href;
  } catch {
    return '';
  }
};

export const credentialKey = (scope: string, { id, scheme, name, location }: Credential) =>
  JSON.stringify([scope, id, scheme, name, location]);

export const credentialHint = (item: Credential) =>
  item.scheme === 'apiKey'
    ? 'API key'
    : item.scheme === 'basic'
      ? 'username:password'
      : 'Bearer token';
export const destination = (item: Credential) => {
  if (item.scheme === 'apiKey') {
    const location = item.location === 'query' ? 'query parameter' : item.location;
    return `${item.name} ${location}`;
  }
  if (!supportedCredential(item)) return item.scheme || 'Unknown scheme';
  return `Authorization: ${item.scheme === 'basic' ? 'Basic' : 'Bearer'}`;
};

// A request-local value, including an explicitly cleared field, takes precedence.
// Optional operations remain anonymous until the reader selects a scheme.
export const authorizedDraft = (op: Operation, draft: Draft, scope: string, vault: Vault) => {
  const lookup = (item: Credential) => (scope ? vault.get(credentialKey(scope, item)) : undefined);
  const match = op.auth.findIndex((group) => group.length && group.every(lookup));
  const auth =
    draft.selectedAuth ||
    Object.keys(draft.secrets).length ||
    match === -1 ||
    op.auth.some((group) => !group.length)
      ? draft.auth
      : match;
  const shared = Object.fromEntries(
    (op.auth[auth] ?? []).map((item) => [item.id, lookup(item) ?? ''])
  );
  return { request: { ...draft, auth, secrets: { ...shared, ...draft.secrets } }, shared };
};
