// The public example accepts small JSON bodies only. Bound both chunked and
// fixed-size uploads before parsing them, independent of the hosting provider.
export const readDemoBody = async (request: Request): Promise<unknown> => {
  const limit = 32 * 1024;
  const tooLarge = () =>
    Response.json({ error: 'Use a JSON payload of 32 KiB or less.' }, { status: 413 });
  if (Number(request.headers.get('content-length')) > limit) return tooLarge();
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        return tooLarge();
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
};
