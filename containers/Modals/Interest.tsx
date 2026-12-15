'use client';

import { ArrowRight, ArrowUpRight, Cloud, MessagesSquare, ShieldCheck } from 'lucide-react';
import { Modal } from '@/ui/components/Modal';
import { cloudPlans } from '@/website/offers';
import { InterestForm, type Purpose } from '../Forms/InterestForm';

export const InterestDialog = ({
  purpose,
  label,
  className,
}: {
  purpose: Purpose;
  label: string;
  className: string;
}) => {
  const plan = purpose.kind === 'waitlist' ? cloudPlans[purpose.topic] : undefined;
  const service = purpose.kind === 'service';
  const Icon = plan ? Cloud : service ? MessagesSquare : ShieldCheck;
  return (
    <Modal>
      <Modal.Trigger
        className={className}
        aria-describedby={service ? 'service-' + purpose.topic : undefined}
      >
        {label}
        {plan ? (
          <ArrowRight size={17} aria-hidden="true" />
        ) : (
          <ArrowUpRight size={17} aria-hidden="true" />
        )}
      </Modal.Trigger>
      <Modal.Content className="interestDialog">
        <div className="interestBody">
          <div className="interestHeading">
            <Icon size={22} aria-hidden="true" />
            <Modal.Close aria-label="Close form" />
          </div>
          <Modal.Title>
            {plan
              ? 'Join the ' + plan.name + ' waitlist'
              : service
                ? 'Discuss your project'
                : 'Manage your data'}
          </Modal.Title>
          <InterestForm purpose={purpose} />
        </div>
      </Modal.Content>
    </Modal>
  );
};
