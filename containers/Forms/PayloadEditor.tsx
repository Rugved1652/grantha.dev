import { useText } from '@/ui/components/Language';
import { Button } from '@/ui/components/Button';
import { TextArea } from '@/ui/components/TextArea';
import { useId, useMemo, useState } from 'react';
import { Check, RotateCcw, Braces } from 'lucide-react';
import { CodeBlock } from '@/ui/components/CodeBlock';
import { Copy } from '@/ui/components/Copy';
import { jsonPreview } from '@/lib/json-preview';

interface PayloadProps {
  value: string;
  example: string;
  required: boolean;
  mime: string;
  change: (value: string) => void;
}

export const PayloadEditor = ({ value, example, required, mime, change }: PayloadProps) => {
  const t = useText();
  const [preview, setPreview] = useState(false);
  const statusId = useId();
  const json = mime.includes('json');
  const { pretty, error } = useMemo(
    () => (json && value ? jsonPreview(value, t) : {}),
    [json, value, t]
  );
  const shown = preview && !!value;
  const reset = () => {
    setPreview(false);
    change(example);
  };
  return (
    <div className="payloadEditor">
      <div className="viewerBar">
        <Button
          variant="plain"
          type="button"
          aria-pressed={!shown}
          onClick={() => setPreview(false)}
        >
          {t('Edit')}
        </Button>
        <Button
          variant="plain"
          type="button"
          aria-pressed={shown}
          aria-label={t('Preview payload')}
          disabled={!value}
          onClick={() => setPreview(true)}
        >
          {t('Preview')}
        </Button>
        <div>
          {json && (
            <Button
              variant="plain"
              type="button"
              className="formatJson"
              aria-label={t('Format JSON')}
              title={t('Format JSON')}
              disabled={!pretty}
              onClick={() => {
                if (pretty) change(pretty);
                setPreview(false);
              }}
            >
              <Braces size={14} />
              {t('Format')}
            </Button>
          )}
          <Button
            variant="plain"
            type="button"
            title={t('Restore example')}
            aria-label={t('Restore example')}
            onClick={reset}
          >
            <RotateCcw size={14} />
          </Button>
          <Copy label="Copy payload" value={shown ? (pretty ?? value) : value} disabled={!value} />
        </div>
      </div>
      {shown ? (
        <CodeBlock value={pretty ?? value} wrap />
      ) : (
        <TextArea
          validationState={error ? 'error' : 'default'}
          errorTextId={error ? statusId : undefined}
        >
          <TextArea.Input
            aria-label={t('Request body')}
            autoCapitalize="off"
            spellCheck={false}
            required={required}
            value={value}
            onChange={(event) => change(event.target.value)}
            rows={Math.min(12, Math.max(4, value.split('\n', 13).length))}
          />
        </TextArea>
      )}
      {json && value && (
        <div id={statusId} className="payloadState" data-invalid={!!error} role="status">
          {error || (
            <>
              <Check size={13} />
              {t('Valid JSON')}
            </>
          )}
        </div>
      )}
    </div>
  );
};
