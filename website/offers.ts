import type { FeedbackTopic, Plan, Service } from '@/utils/validations/interestSchema';

export const cloudPlans = {
  cloud: {
    name: 'Cloud',
    monthly: 19,
    summary: 'For a team publishing its first API.',
    features: [
      '1 hosted project and 3 editors',
      'Custom domain with HTTPS',
      'Automatic deploys from GitHub',
      'Previews for pull requests',
      '30 days of analytics',
    ],
  },
  pro: {
    name: 'Pro',
    monthly: 49,
    summary: 'For teams managing several APIs.',
    features: [
      '5 hosted projects and 10 editors',
      'All Cloud publishing tools',
      'Private documentation',
      'API monitoring and AI credits',
      '12 months of analytics',
    ],
  },
} satisfies Record<Plan, { name: string; monthly: number; summary: string; features: string[] }>;

export const serviceOffers = {
  swagger: {
    name: 'Swagger UI migration',
    price: 'From $299',
    description:
      'Bring your OpenAPI spec. We’ll set up your reference, playground and first guide.',
  },
  migration: {
    name: 'Docs migration',
    price: 'From $499',
    description:
      'Move from Mintlify, GitBook or another platform. We’ll port your guides and map old links.',
  },
  implementation: {
    name: 'Custom implementation',
    price: 'From $999',
    description:
      'We’ll design your homepage, adapt the Vayu UI theme and deploy the site in your environment.',
  },
  enterprise: {
    name: 'Enterprise',
    price: 'By quote',
    description: 'Talk to us about a private rollout, multiple teams or ongoing support.',
  },
} satisfies Record<Service, { name: string; price: string; description: string }>;

export const feedbackTopics = {
  idea: 'Feature idea',
  problem: 'Something isn’t working',
  other: 'General feedback',
  privacy: 'Remove my data or leave the waitlist',
} satisfies Record<FeedbackTopic, string>;
