'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { CodeXml, ScanEye, Maximize2, Minimize2, RotateCcw, SquareTerminal } from 'lucide-react';
import { Button } from '@/ui/components/Button';
import Tabs from '@/ui/components/Tab';
import { useText } from '@/ui/components/Language';

interface Props {
  enabled: boolean;
  ready: boolean;
  busy?: boolean;
  reset: () => void;
  resetLabel?: string;
  children: ReactNode;
  preview: ReactNode;
  code?: ReactNode;
  result: ReactNode;
  className?: string;
}

// The transport and editor state stay in the caller, so expanding the
// playground or switching tabs never restarts a session.
export const PlaygroundPanel = ({
  enabled,
  ready,
  busy,
  reset,
  resetLabel = 'Reset request',
  children,
  preview,
  code,
  result,
  className,
}: Props) => {
  const t = useText();
  const [tab, setTab] = useState('Playground');
  const editing = tab === 'Playground';
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<HTMLElement>(null);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key === 'Enter' &&
        editing &&
        enabled &&
        (!document.querySelector('dialog[open]') || dialog.current?.open) &&
        (request.current?.contains(event.target as Node) ||
          document.querySelectorAll('.request').length === 1)
      ) {
        event.preventDefault();
        request.current?.querySelector('form')?.requestSubmit();
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, [editing, enabled]);

  const panels = (
    <div className={className ? 'playground ' + className : 'playground'} inert={!ready}>
      <section ref={request} className="request panel" aria-label={t('Request')}>
        <Tabs variant="panel" value={tab} onValueChange={setTab}>
          <div className="playTabs">
            <Tabs.List aria-label={t('Request views')}>
              <Tabs.Trigger value="Playground">
                <SquareTerminal size={16} />
                {t('Playground')}
              </Tabs.Trigger>
              <Tabs.Trigger value="Preview">
                <ScanEye size={16} />
                {t('Preview')}
              </Tabs.Trigger>
              {code && (
                <Tabs.Trigger value="Code">
                  <CodeXml size={17} />
                  {t('Code')}
                </Tabs.Trigger>
              )}
            </Tabs.List>
            <Button
              variant="plain"
              type="button"
              className="control"
              title={t(resetLabel)}
              aria-label={t(resetLabel)}
              disabled={busy}
              onClick={() => {
                reset();
                setTab('Playground');
              }}
            >
              <RotateCcw size={15} />
            </Button>
            <Button
              variant="plain"
              type="button"
              className="control"
              title={expanded ? t('Minimize') : t('Expand playground')}
              aria-label={expanded ? t('Minimize') : t('Expand playground')}
              onClick={() => {
                if (expanded) dialog.current?.close();
                else {
                  setExpanded(true);
                  dialog.current?.showModal();
                }
              }}
            >
              {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </Button>
          </div>
          <Tabs.Content value="Playground">{children}</Tabs.Content>
          <Tabs.Content value="Preview">{preview}</Tabs.Content>
          {code && <Tabs.Content value="Code">{code}</Tabs.Content>}
        </Tabs>
      </section>
      {result}
    </div>
  );
  return (
    <>
      {!expanded && panels}
      <dialog
        aria-label={t('Expanded playground')}
        ref={dialog}
        className="expanded"
        onClose={() => setExpanded(false)}
      >
        {expanded && panels}
      </dialog>
    </>
  );
};
