import { useText } from '@/ui/components/Language';
import { Button } from '@/ui/components/Button';
import { useState } from 'react';
import type { Node } from 'jsonc-parser';
import { ChevronRight } from 'lucide-react';

interface BranchProps {
  raw: string;
  node: Node;
  name?: string;
  level: number;
}

const Branch = ({ raw, node, name, level }: BranchProps) => {
  const t = useText();
  const [open, setOpen] = useState(level < 2);
  const [limit, setLimit] = useState(50);
  const label = name !== undefined && <span className="treeKey">{name}: </span>;
  if (node.type !== 'array' && node.type !== 'object') {
    return (
      <div className="treeValue">
        {label}
        <span data-type={node.type}>{raw.slice(node.offset, node.offset + node.length)}</span>
      </div>
    );
  }
  const items = node.children ?? [];
  const shape = node.type === 'array' ? ['[', ']'] : ['{', '}'];
  return (
    <div className="treeBranch">
      <Button variant="plain" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        <ChevronRight size={13} />
        <span>
          {label}
          {shape[0]}
          {items.length}
          {shape[1]}
        </span>
      </Button>
      {open && (
        <div className="treeChildren">
          {items.slice(0, limit).map((item, i) => {
            const [key, value] = item.children ?? [];
            const property = item.type === 'property';
            return (
              <Branch
                key={item.offset}
                raw={raw}
                node={property ? value : item}
                name={property ? raw.slice(key.offset, key.offset + key.length) : String(i)}
                level={level + 1}
              />
            );
          })}
          {items.length > limit && (
            <Button variant="plain" type="button" onClick={() => setLimit(limit + 50)}>
              {t('Show more')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export const JsonTree = ({ root, raw }: { root: Node; raw: string }) => {
  const t = useText();
  return (
    <div className="tree" tabIndex={0} role="group" aria-label={t('JSON tree')}>
      <Branch raw={raw} node={root} level={0} />
    </div>
  );
};
