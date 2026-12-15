import type { PreparedRequest } from '@/Types/sandbox.types';

export const languages = ['cURL', 'JavaScript', 'Python'] as const;
export type Language = (typeof languages)[number];
const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
const literal = (value: string) => JSON.stringify(value);

export const snippet = (
  { method, url, headers, body }: PreparedRequest,
  language: Language
): string => {
  const form = body instanceof FormData;
  const file = body instanceof File;
  const entries = form ? [...body.entries()] : [];
  const options = {
    method,
    ...(Object.keys(headers).length ? { headers } : {}),
    credentials: 'omit',
    redirect: 'error',
  };
  switch (language) {
    case 'JavaScript': {
      const lines: string[] = [];
      if (form) {
        lines.push('const body = new FormData();');
        for (const [name, value] of entries) {
          const part =
            typeof value === 'string'
              ? literal(value)
              : `document.getElementsByName(${literal(name)})[0].files[0]`;
          lines.push(`body.append(${literal(name)}, ${part});`);
        }
      } else if (file)
        lines.push('const body = document.querySelector(\'input[type="file"]\').files[0];');
      else if (body) lines.push(`const body = ${literal(body)};`);
      lines.push(
        `const response = await fetch(${literal(url)}, {`,
        ...Object.entries(options).map(
          ([key, value]) => `  ${key}: ${JSON.stringify(value, null, 2).replaceAll('\n', '\n  ')},`
        ),
        ...(body ? ['  body,'] : []),
        '});',
        'console.log(response.status, await response.text());'
      );
      return lines.join('\n');
    }
    case 'Python': {
      const lines = ['import requests'];
      if (file || form) lines.push('from pathlib import Path');
      lines.push(
        '',
        'response = requests.request(',
        `    "${method}",`,
        `    ${literal(url)},`,
        `    headers=${JSON.stringify(headers, null, 2).replaceAll('\n', '\n    ')},`
      );
      if (form) {
        lines.push('    files=[');
        for (const [name, value] of entries) {
          const part =
            typeof value === 'string'
              ? `(None, ${literal(value)})`
              : '("upload.bin", Path("upload.bin").read_bytes())';
          lines.push(`        (${literal(name)}, ${part}),`);
        }
        lines.push('    ],');
      } else if (file) lines.push('    data=Path("upload.bin").read_bytes(),');
      else if (body) lines.push(`    data=${literal(body)}.encode("utf-8"),`);
      return [
        ...lines,
        '    allow_redirects=False,',
        '    timeout=30,',
        ')',
        'print(response.status_code, response.text)',
      ].join('\n');
    }
    case 'cURL': {
      const lines = [
        `curl ${method === 'HEAD' ? '--head' : '--request ' + (/^[a-z\d-]+$/i.test(method) ? method : quote(method))} ${quote(url)}`,
        ...Object.entries(headers).map(([key, value]) => `--header ${quote(key + ': ' + value)}`),
      ];
      for (const [name, value] of entries) {
        lines.push(
          typeof value === 'string'
            ? `--form-string ${quote(name + '=' + value)}`
            : `--form ${quote(name + '=@upload.bin')}`
        );
      }
      if (file) lines.push('--data-binary @upload.bin');
      else if (typeof body === 'string') lines.push(`--data-raw ${quote(body)}`);
      return lines.join(' \\\n  ');
    }
  }
};
