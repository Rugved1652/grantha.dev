import { useText } from '@/ui/components/Language';
import { Fragment } from 'react';

export const HeadersTable = ({ headers }: { headers: Record<string, string> }) => {
  const t = useText();
  return Object.keys(headers).length ? (
    <dl className="headerPairs">
      {Object.entries(headers).map(([key, value]) => (
        <Fragment key={key}>
          <dt>{key}</dt>
          <dd>{value}</dd>
        </Fragment>
      ))}
    </dl>
  ) : (
    <p className="feedback">{t('No headers available.')}</p>
  );
};
