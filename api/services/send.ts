import type { PreparedRequest, Result } from '@/Types/sandbox.types';

export const maxResponseBytes = 1024 * 1024;
export const timeoutMs = 30_000;

const zipSignatures = new Set(['PK\x03\x04', 'PK\x05\x06', 'PK\x07\x08']);

const responseMedia = (headers: Headers) => {
  const type = (headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const disposition = headers.get('content-disposition') ?? '';
  if (
    /^(?:application|multipart)\/(?:x-)?zip(?:-compressed)?$/.test(type) ||
    /(?:^|;)\s*filename\*?\s*=[^;]*\.zip"?\s*(?:;|$)/i.test(disposition)
  )
    return 'application/zip';
  return type;
};

export const send = async (
  { url, method, headers, body }: PreparedRequest,
  signal: AbortSignal
): Promise<Result> => {
  const start = performance.now();
  const response = await fetch(url, {
    method,
    headers,
    body,
    signal,
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  });
  const headersTime = performance.now() - start;
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  const media = responseMedia(response.headers);
  const binary =
    /^(?:(?:image|audio|video|font)\/|application\/(?:pdf|zip|octet-stream|gzip|wasm|x-gzip|x-tar)$)/.test(
      media
    ) && media !== 'image/svg+xml';
  const chunks: BlobPart[] = [];
  let bytes = 0;
  let text = '';
  let truncated = false;
  if (reader) {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const available = maxResponseBytes - bytes;
      if (binary) chunks.push(value.slice(0, available));
      else text += decoder.decode(value.subarray(0, available), { stream: true });
      bytes += Math.min(value.byteLength, available);
      if (value.byteLength > available) {
        truncated = true;
        await reader.cancel();
        break;
      }
    }
  }
  const duration = performance.now() - start;
  text += decoder.decode();
  let file = binary && bytes ? new Blob(chunks, { type: media }) : undefined;
  // Some APIs send ZIPs without a filename or a specific content type.
  if (
    file &&
    media === 'application/octet-stream' &&
    zipSignatures.has(await file.slice(0, 4).text())
  ) {
    file = file.slice(0, file.size, 'application/zip');
  }
  return {
    status: response.status,
    headersTime,
    duration,
    bytes,
    text,
    truncated,
    binary: file,
    headers: Object.fromEntries(response.headers),
  };
};
