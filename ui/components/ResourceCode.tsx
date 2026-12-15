import { CodeBlock } from './CodeBlock';
import { Copy } from './Copy';

export const ResourceCode = ({
  label,
  code,
  copyLabel,
}: {
  label: React.ReactNode;
  code: string;
  copyLabel: string;
}) => (
  <div className="playground resourceCode">
    <div className="panel">
      <div className="resourceCodeHead">
        <span>{label}</span>
        <Copy key={copyLabel} label={copyLabel} text="Copy" value={code} />
      </div>
      <CodeBlock value={code} wrap />
    </div>
  </div>
);
