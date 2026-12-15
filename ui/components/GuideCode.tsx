'use client';

import { useText } from '@/ui/components/Language';
import { useRef, useState, type ComponentProps } from 'react';
import { WrapText } from 'lucide-react';
import { Button } from './Button';
import { Copy } from './Copy';

// Read rendered text on click to keep all whitespace from the highlighted MDX code.
export const GuideCode = ({
  children,
  title,
  className,
  style,
  tabIndex,
  'data-language': language,
}: ComponentProps<'pre'> & { 'data-language'?: string }) => {
  const t = useText();
  const code = useRef<HTMLPreElement>(null);
  const [wrap, setWrap] = useState(true);
  const label = title || language || t('Code');
  const wrapLabel = t('Wrap lines in {name}', { name: label });
  return (
    <div className="guideCode">
      <div>
        <span>{label}</span>
        <Button
          variant="plain"
          aria-label={wrapLabel}
          title={wrapLabel}
          aria-pressed={wrap}
          onClick={() => setWrap(!wrap)}
        >
          <WrapText size={15} />
        </Button>
        <Copy label={title ? t('Copy {name}', { name: title }) : 'Copy code'} source={code} />
      </div>
      <pre ref={code} className={className} style={style} tabIndex={tabIndex ?? 0} data-wrap={wrap}>
        {children}
      </pre>
    </div>
  );
};
