import { useText } from '@/ui/components/Language';
import { Button } from '@/ui/components/Button';
import { Download, FileBox } from 'lucide-react';
import { saveFile } from '@/lib/download';

const extensions = new Map([
  ['application/pdf', 'pdf'],
  ['application/gzip', 'gz'],
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
  ['audio/mpeg', 'mp3'],
  ['video/mp4', 'mp4'],
]);

export const BinaryBody = ({ blob, truncated }: { blob: Blob; truncated: boolean }) => {
  const t = useText();
  return (
    <div className="binaryBody">
      <FileBox size={21} />
      <div>
        <strong>{t('Binary response')}</strong>
        <code>{blob.type}</code>
        {blob.type === 'application/zip' ? (
          <p>{t('ZIP downloads are disabled.')}</p>
        ) : truncated ? (
          <p>{t('The file exceeds the 1 MiB limit. Use cURL to download the complete file.')}</p>
        ) : (
          <Button
            variant="plain"
            type="button"
            onClick={() => saveFile('response.' + (extensions.get(blob.type) ?? 'bin'), blob)}
          >
            <Download size={14} />
            {t('Download file')}
          </Button>
        )}
      </div>
    </div>
  );
};
