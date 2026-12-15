const readMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

export const browserMethod = (method: string) =>
  !['CONNECT', 'TRACE', 'TRACK'].includes(method.toUpperCase());

export const canSend = (method: string, mode = process.env.GRANTHA_PLAYGROUND_MODE ?? 'live') =>
  browserMethod(method) && (mode === 'live' || (mode === 'read-only' && readMethods.has(method)));
