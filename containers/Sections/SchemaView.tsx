'use client';
import { useText } from '@/ui/components/Language';
import { Button } from '@/ui/components/Button';

import { useState, useMemo, type ReactNode } from 'react';
import { Braces, ListTree, Terminal, FileText } from 'lucide-react';
import { CodeBlock } from '@/ui/components/CodeBlock';
import { Copy } from '@/ui/components/Copy';
import { jsonPreview } from '@/lib/json-preview';

export interface Command {
  curl?: string;
  error?: string;
  secured: boolean;
}

export const CopyCommand = ({ command, label }: { command: Command; label: string }) => {
  const t = useText();
  return (
    <Copy
      label={label}
      text="Copy cURL"
      value={command.curl}
      disabled={!command.curl}
      hint={
        command.error ||
        (command.secured
          ? t('Copy cURL with authentication placeholders')
          : t('Copy cURL for the current request'))
      }
    />
  );
};

interface SchemaViewProps {
  label: string;
  value: string;
  json: boolean;
  command?: Command;
  children?: ReactNode;
  options?: ReactNode;
  note?: string;
}

export const SchemaView = ({
  label,
  value,
  json,
  command,
  children,
  options,
  note,
}: SchemaViewProps) => {
  const t = useText();
  const [view, setView] = useState<'fields' | 'example' | 'curl'>('fields');
  const parsed = useMemo(() => (json && value ? jsonPreview(value, t) : {}), [json, value, t]);
  const source = parsed.pretty ?? value;
  const active = view === 'fields' && !children ? 'example' : view;
  const showingCurl = active === 'curl' && !!command;
  const format = json ? 'JSON' : 'Example';
  const Icon = json ? Braces : FileText;
  return (
    <div className="schemaBox" role="group" aria-label={t('{label} reference', { label })}>
      <div className="schemaTools">
        <div className="schemaSwitch">
          {children && (
            <Button
              variant="plain"
              type="button"
              aria-pressed={active === 'fields'}
              onClick={() => setView('fields')}
            >
              <ListTree size={15} />
              {t('Fields')}
            </Button>
          )}
          <Button
            variant="plain"
            type="button"
            aria-pressed={active === 'example'}
            onClick={() => setView('example')}
          >
            <Icon size={15} />
            {t(format)}
          </Button>
          {command && (
            <Button
              variant="plain"
              type="button"
              aria-pressed={active === 'curl'}
              onClick={() => setView('curl')}
            >
              <Terminal size={15} />
              cURL
            </Button>
          )}
        </div>
        {showingCurl ? (
          <CopyCommand command={command} label={t('Copy cURL from {label}', { label })} />
        ) : (
          <Copy
            label={t(json ? 'Copy JSON for {label}' : 'Copy example for {label}', { label })}
            text={json ? 'Copy JSON' : 'Copy example'}
            value={source}
            disabled={!source || !!parsed.error}
            hint={parsed.error || undefined}
          />
        )}
      </div>
      {children && <div hidden={active !== 'fields'}>{children}</div>}
      {active === 'fields' ? null : showingCurl ? (
        <>
          {command.curl ? (
            <CodeBlock value={command.curl} wrap />
          ) : (
            <p className="schemaHint">{command.error || t('Preparing cURL…')}</p>
          )}
          {command.secured && (
            <p className="schemaNote">
              {t('Replace the credential placeholders before running this command.')}
            </p>
          )}
        </>
      ) : (
        <>
          {options}
          {parsed.error && (
            <p role="status" className="schemaHint invalid">
              {parsed.error}
            </p>
          )}
          {source ? (
            <CodeBlock value={source} wrap />
          ) : (
            <p className="schemaHint">
              {note || t('No example is available for this content type.')}
            </p>
          )}
          {source && note && <p className="schemaNote">{note}</p>}
        </>
      )}
    </div>
  );
};
