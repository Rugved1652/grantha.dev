import { addParam, applyReserved } from './parameters';
import { browserMethod } from './playground-policy';
import { RequestInputError } from './languages';
import { encodeBody } from './body';
import type { Credential, Operation, Parameter, Server } from '@/Types/openapi.types';
import type { Draft, PreparedRequest } from '@/Types/sandbox.types';

export const keyFor = (param: Parameter) => `${param.location}:${param.name}`;
export const initialDraft = (op: Operation): Draft => ({
  server: 0,
  variables: {},
  example: 0,
  files: {},
  parts: {},
  auth: Math.max(
    0,
    op.auth.findIndex((group) => !group.length)
  ),
  content: 0,
  secrets: {},
  fields: Object.fromEntries(op.parameters.map((param) => [keyFor(param), param.initial])),
  body: op.body?.content[0]?.example ?? '',
});

const authValue = (scheme: Credential, input: string, preview: boolean) => {
  switch (scheme.scheme) {
    case 'basic': {
      if (preview) return 'Basic <base64-credentials>';
      if (!input.includes(':')) throw Error('Enter Basic credentials as username:password.');
      const bytes = new TextEncoder().encode(input);
      return 'Basic ' + btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
    }
    case 'apiKey':
      return preview ? '<api-key>' : input;
    case 'oauth2':
    case 'openIdConnect':
    case 'bearer':
      return 'Bearer ' + (preview ? '<token>' : input.trim().replace(/^Bearer\s+/i, ''));
    default:
      throw new RequestInputError('Unsupported authentication scheme: {name}.', {
        name: scheme.id,
      });
  }
};

export const serverUrl = (server: Server, draft: Pick<Draft, 'variables'>) =>
  server.template.replace(/\{([^}]+)\}/g, (_, key: string) => {
    const variable = server.variables.find((item) => item.name === key);
    const input = draft.variables[key];
    return variable?.choices.includes(input) ? input : (variable?.value ?? '');
  });

export const prepare = (
  op: Operation,
  draft: Draft,
  origin: string,
  preview = false
): PreparedRequest => {
  const base = new URL(serverUrl(op.servers[draft.server], draft), origin);
  if (!['https:', 'http:'].includes(base.protocol) || base.username || base.password)
    throw Error('Choose an HTTP(S) server without embedded credentials.');
  if (!preview && !browserMethod(op.method))
    throw Error('This HTTP method is unavailable in the browser.');
  base.hash = '';
  const headers = new Map<string, string>();
  const query = base.searchParams;
  let path = op.path;
  for (const param of op.parameters) {
    const raw = draft.fields[keyFor(param)] ?? '';
    if (!preview && param.required && !raw.trim())
      throw new RequestInputError('Enter a value for {name}.', { name: param.name });
    path = addParam(param, raw, base, headers, path);
  }
  for (const scheme of op.auth[draft.auth] ?? []) {
    const secret = Object.hasOwn(draft.secrets, scheme.id) ? draft.secrets[scheme.id] : '';
    if (!preview && !secret.trim())
      throw new RequestInputError('Enter credentials for {name}.', { name: scheme.id });
    if (!preview && /[\r\n]/.test(secret)) throw Error('Credentials must be a single line.');
    const value = authValue(scheme, secret, preview);
    if (scheme.location === 'query') query.set(scheme.name, value);
    else if (scheme.location === 'header') headers.set(scheme.name, value);
    else throw Error('Browser requests cannot set authentication cookies manually.');
  }
  let body: PreparedRequest['body'];
  const content = op.body?.content[draft.content];
  if (content && !['GET', 'HEAD'].includes(op.method.toUpperCase())) {
    body = encodeBody(draft, content, preview, Boolean(op.body?.required));
    if (body !== undefined && !(body instanceof FormData))
      headers.set('Content-Type', content.mime);
  }
  applyReserved(
    base,
    op.parameters,
    (op.auth[draft.auth] ?? []).filter((item) => item.location === 'query').map((item) => item.name)
  );
  base.pathname = base.pathname.replace(/\/$/, '') + path;
  return { url: base.href, headers: Object.fromEntries(headers), method: op.method, body };
};
