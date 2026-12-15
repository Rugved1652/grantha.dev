import type { Texts } from '@/Types/documentation.types';

export const translate =
  (texts: Texts) =>
  (key: string, values: Readonly<Record<string, string | number>> = {}) => {
    const text = Object.hasOwn(texts, key) ? texts[key] : key;
    return text.replace(/\{(\w+)\}/g, (token, name: string) =>
      Object.hasOwn(values, name) ? String(values[name]) : token
    );
  };

export type Translate = ReturnType<typeof translate>;
export const english = translate({});

// Preserve human-readable errors for CLI consumers and tests. In the browser,
// interpolate parameter names only after translating the message template.
export class RequestInputError extends Error {
  constructor(
    readonly template: string,
    readonly values: Record<string, string>
  ) {
    super(english(template, values));
  }
}

export const inputMessage = (error: unknown, t: Translate) => {
  if (error instanceof RequestInputError) return t(error.template, error.values);
  return t(error instanceof Error ? error.message : 'Invalid request.');
};
