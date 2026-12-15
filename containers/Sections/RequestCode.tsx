'use client';

import { useState } from 'react';
import { languages, snippet, type Language } from '@/lib/snippets';
import { useOperationRequest } from '@/api/hooks/useOperationRequest';
import { Choice, indexed } from '@/ui/components/Choice';
import { Button } from '@/ui/components/Button';
import { Copy } from '@/ui/components/Copy';
import { CodeBlock } from '@/ui/components/CodeBlock';
import { useText } from '@/ui/components/Language';

export const RequestCode = () => {
  const t = useText();
  const { op, request, curl, error, secured } = useOperationRequest();
  const [language, setLanguage] = useState<Language>('cURL');
  const [selection, setSelection] = useState(-1);
  const examples = op.samples.filter((sample) => sample.source);
  const authored = examples[selection];
  const example = authored?.source ?? (request && curl ? snippet(request, language) : '');
  return (
    <>
      {examples.length > 0 && (
        <div className="exampleOptions">
          <Choice
            label={t('Code example')}
            value={selection}
            onChange={setSelection}
            options={[
              { label: t('Current request'), value: -1 },
              ...indexed(examples, (item) => item.label),
            ]}
          />
        </div>
      )}
      {example ? (
        <div className="snippet">
          <div>
            {authored ? (
              <span>{authored.language}</span>
            ) : (
              languages.map((item) => (
                <Button
                  variant="plain"
                  key={item}
                  aria-pressed={item === language}
                  onClick={() => setLanguage(item)}
                >
                  {item}
                </Button>
              ))
            )}
            <Copy label="Copy code" value={example} />
          </div>
          <CodeBlock value={example} />
          {authored ? (
            <p>
              {t(
                'Example from the specification. Changes to your request do not affect this code.'
              )}
            </p>
          ) : (
            secured && <p>{t('Authentication values are replaced with placeholders.')}</p>
          )}
        </div>
      ) : (
        <p className="feedback error" role="alert">
          {error}
        </p>
      )}
    </>
  );
};
