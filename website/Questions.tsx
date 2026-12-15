'use client';

import { Plus } from 'lucide-react';
import { Collapsible } from '@/ui/components/Collapsible';

const questions = [
  [
    'Does self-hosting require an account?',
    'No. Run Grantha on your own infrastructure without an account or a license key. You only pay for your own hosting.',
  ],
  [
    'Can I use Grantha for commercial projects?',
    'Yes. The framework and included Vayu UI components use the MIT license. Keep the copyright and permission notices with any copies you distribute.',
  ],
  [
    'Will I pay per endpoint or playground request?',
    'The framework has no endpoint or request limits. Playground requests go to the API you configure. Your API provider’s limits and fees still apply.',
  ],
  [
    'When can I use Cloud?',
    'We’re collecting early access requests. The hosted plans and prices are proposals, and there’s no launch date yet. Joining the waitlist creates no subscription.',
  ],
  [
    'What happens when I request a quote?',
    'Emerald Tech Labs will review your requirements and follow up by email. You’ll agree on the scope, timing and cost before any work begins.',
  ],
] as const;

export const Questions = () => (
  <div className="planQuestions">
    {questions.map(([question, answer]) => (
      <Collapsible key={question}>
        <Collapsible.Trigger>
          {question}
          <Plus size={18} aria-hidden="true" />
        </Collapsible.Trigger>
        <Collapsible.Content>
          <p>{answer}</p>
        </Collapsible.Content>
      </Collapsible>
    ))}
  </div>
);
