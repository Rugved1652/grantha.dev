'use client';
import { useText } from '@/ui/components/Language';
import { TextField } from '@/ui/components/TextInput';

import { Button } from '@/ui/components/Button';

import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { credentialHint } from '@/lib/authorization';
import type { Credential } from '@/Types/openapi.types';

interface SecretInputProps {
  scheme: Credential;
  value: string;
  required?: boolean;
  onChange: (value: string) => void;
  id?: string;
}

export const SecretInput = ({ scheme, value, required, onChange, id }: SecretInputProps) => {
  const t = useText();
  const [visible, setVisible] = useState(false);
  const generated = useId();
  const action = visible ? t('Hide credential') : t('Show credential');
  return (
    <span className="secretInput">
      <TextField
        id={id ?? generated}
        type={visible ? 'text' : 'password'}
        spellCheck={false}
        autoCapitalize="none"
        autoComplete="off"
        aria-label={scheme.id}
        required={required}
        placeholder={t(credentialHint(scheme))}
        value={value}
        onChange={onChange}
      />
      <Button
        variant="plain"
        type="button"
        title={action}
        aria-label={action}
        aria-controls={id ?? generated}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOff size={15} /> : <Eye size={15} />}
      </Button>
    </span>
  );
};
