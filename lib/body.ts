import { RequestInputError } from './languages';
import type { Media } from '@/Types/openapi.types';
import type { Draft, PreparedRequest } from '@/Types/sandbox.types';

export const binary = (content: Media) =>
  content.mime === 'application/octet-stream' || content.schema.format === 'binary';
export const multipart = (content: Media) => content.mime === 'multipart/form-data';
export const formValues = (content: Media, example: number): Record<string, string> => {
  const source = content.examples[example]?.value ?? content.example;
  if (!multipart(content) || !source) return {};
  let data: unknown;
  try {
    data = JSON.parse(source);
  } catch {
    // Some specs supply a textual multipart example instead of individual fields.
    return {};
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      typeof value === 'string' ? value : JSON.stringify(value),
    ])
  );
};

export const multipartPreview = (
  content: Media,
  example: number,
  parts: Record<string, string>
) => {
  const defaults = formValues(content, example);
  const fields = content.schema.fields.flatMap(({ format, name }) => {
    const value = format === 'binary' ? '<file>' : (parts[name] ?? defaults[name]);
    return value ? [[name, value]] : [];
  });
  return JSON.stringify(Object.fromEntries(fields), null, 2);
};

export const encodeBody = (
  draft: Draft,
  content: Media,
  preview: boolean,
  required: boolean
): PreparedRequest['body'] => {
  const { body, files, parts } = draft;
  const { mime, schema } = content;
  if (binary(content)) {
    if (preview) return new File([], 'upload.bin');
    if (required && !files.body) throw Error('Choose a file to send.');
    return files.body;
  }
  if (multipart(content)) {
    const data = new FormData();
    const defaults = formValues(content, draft.example);
    for (const item of schema.fields) {
      const { name } = item;
      const value =
        item.format === 'binary'
          ? preview
            ? new File([], 'upload.bin')
            : files[name]
          : (parts[name] ?? defaults[name]);
      if (!preview && !value && item.required)
        throw new RequestInputError('Provide a value for {name}.', { name });
      if (value) data.append(name, value);
    }
    return data;
  }
  if (!preview && required && !body.trim()) throw Error('Enter a request body.');
  if (!body) return undefined;
  if (mime.includes('json')) {
    try {
      JSON.parse(body);
    } catch {
      throw Error('Enter valid JSON in the request body.');
    }
  }
  if (mime === 'application/x-www-form-urlencoded' && body.trim().startsWith('{')) {
    const data: unknown = JSON.parse(body);
    if (data && typeof data === 'object')
      return new URLSearchParams(Object.entries(data).map(([k, v]) => [k, String(v)])).toString();
  }
  return body;
};
