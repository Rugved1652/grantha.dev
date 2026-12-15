'use client';

import { Scale } from 'lucide-react';
import { Copy } from '@/ui/components/Copy';
import { Modal } from '@/ui/components/Modal';

export const License = ({ text }: { text: string }) => {
  const [title, ...paragraphs] = text.trim().split(/\r?\n\r?\n/);
  return (
    <Modal>
      <Modal.Trigger>
        <Scale size={15} aria-hidden="true" /> MIT License
      </Modal.Trigger>
      <Modal.Content className="productLicense">
        <form method="dialog">
          <div className="licenseHeading">
            <Scale size={20} aria-hidden="true" />
            <Modal.Title>{title}</Modal.Title>
            <Modal.Close aria-label="Close license" />
          </div>
          <div className="licenseText" role="region" aria-label="License terms" tabIndex={0}>
            {paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <Copy value={text} label="Copy license" text="Copy license" />
        </form>
      </Modal.Content>
    </Modal>
  );
};
