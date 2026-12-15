import { useText } from '@/ui/components/Language';
import { TextField } from '@/ui/components/TextInput';
import { Button } from '@/ui/components/Button';
import { Paperclip, X } from 'lucide-react';
import type { Media } from '@/Types/openapi.types';
import type { Draft } from '@/Types/sandbox.types';
import { binary, formValues } from '@/lib/body';

interface UploadProps {
  content: Media;
  required: boolean;
  draft: Draft;
  update: (changes: Partial<Draft>) => void;
}

export const Upload = ({ content, required, draft, update }: UploadProps) => {
  const t = useText();
  const defaults = formValues(content, draft.example);
  const fields = binary(content)
    ? [{ name: 'body', format: 'binary', required }]
    : content.schema.fields;
  return (
    <div className="upload">
      {fields.map((item) => {
        const { name } = item;
        const file = draft.files[name];
        const setFile = (value?: File) => update({ files: { ...draft.files, [name]: value } });
        return (
          <label key={name}>
            <span>
              {name}
              {item.required && <b aria-hidden>*</b>}
            </span>
            {item.format === 'binary' ? (
              file ? (
                <Button
                  variant="plain"
                  type="button"
                  aria-label={t('Remove {file}', { file: file.name })}
                  onClick={() => setFile()}
                >
                  <Paperclip size={13} />
                  <span>{file.name}</span>
                  <X size={13} />
                </Button>
              ) : (
                <input
                  type="file"
                  required={item.required}
                  onChange={(event) => setFile(event.target.files?.[0])}
                />
              )
            ) : (
              <TextField
                value={draft.parts[name] ?? defaults[name] ?? ''}
                required={item.required}
                onChange={(next) => update({ parts: { ...draft.parts, [name]: next } })}
              />
            )}
          </label>
        );
      })}
    </div>
  );
};
