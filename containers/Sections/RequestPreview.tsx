import { useText } from '@/ui/components/Language';
import { BodyViewer } from '@/ui/components/BodyViewer';
import { Copy } from '@/ui/components/Copy';
import { HeadersTable } from '@/ui/components/HeadersTable';
import { CodeBlock } from '@/ui/components/CodeBlock';
import type { PreparedRequest } from '@/Types/sandbox.types';

export const RequestPreview = ({
  request,
  curl,
  secured,
}: {
  request: PreparedRequest;
  curl: string;
  secured: boolean;
}) => {
  const t = useText();
  const { method, url, headers, body } = request;
  const parts =
    body instanceof FormData
      ? [...body.entries()]
          .map(([name, value]) => name + ': ' + (typeof value === 'string' ? value : '[file]'))
          .join('\n')
      : '';
  return (
    <div className="requestPreview">
      <div className="previewTitle">
        {t('Request URL')} <Copy label="Copy request URL" value={url} />
      </div>
      <code className="previewUrl">
        <strong>{method}</strong> {url}
      </code>
      {Object.keys(headers).length > 0 && (
        <>
          <div className="previewTitle">{t('Headers')}</div>
          <HeadersTable headers={headers} />
        </>
      )}
      {body && (
        <>
          <div className="previewTitle">
            {t('Payload')} {typeof body === 'string' && <Copy label="Copy payload" value={body} />}
          </div>
          {typeof body === 'string' ? (
            <BodyViewer raw={body} fileName="payload" />
          ) : (
            <CodeBlock value={parts || '[binary file]'} wrap />
          )}
        </>
      )}
      {secured && <p>{t('Authentication values are replaced with placeholders.')}</p>}
      <Copy label="Copy cURL" text="Copy cURL" value={curl} />
    </div>
  );
};
