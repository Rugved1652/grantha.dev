import type { Plan } from '@/utils/validations/interestSchema';

// Three line drawings based on Grantha's stacked-page mark.
export const PlanArt = ({ plan }: { plan: 'free' | Plan }) => (
  <svg
    className="planArt"
    width="65"
    height="52"
    viewBox="0 0 76 60"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {plan === 'free' && (
      <>
        <path d="m7 35 27 13 32-13v6L34 55 7 41z" fill="var(--action)" />
        <path d="m7 29 27 13 32-13-29-12z" fill="var(--page)" />
        <path d="M7 21 36 8l30 13-32 14z" fill="var(--accent-soft)" />
        <path d="m32 18-7 3 6 3m8-7 7 3-7 4" />
        <path d="M57 11l3-6m3 10 7-3" stroke="var(--accent)" />
      </>
    )}
    {plan === 'cloud' && (
      <>
        <path d="M15 44C1 34 13 20 23 24 27 6 51 6 56 24 70 19 76 44 58 44Z" fill="var(--action)" />
        <path d="M16 39C1 37 3 16 19 18 26-1 52 3 54 19 71 17 74 39 57 39Z" fill="var(--page)" />
        <path d="M31 53V34h-7l12-12 12 12h-7v19z" fill="var(--action)" />
        <path d="M22 47v5m28-5v4m13-38 6-5m-4 11 7 1" stroke="var(--accent)" />
      </>
    )}
    {plan === 'pro' && (
      <>
        <path d="M14 31v-9m35 19 8 6M20 40l-7 9" strokeDasharray="3 4" />
        <path d="m5 14 12-6 13 6v7l-13 6-12-6z" fill="var(--page)" />
        <path d="m5 14 12 6 13-6-13-6z" fill="var(--action)" />
        <path d="M17 20v7" />
        <path d="m24 28 22-11 22 11v12L46 51 24 40Z" fill="var(--page)" />
        <path d="m24 28 22 11 22-11-22-11z" fill="var(--action)" />
        <path d="m24 34 22 11 22-11M46 39v12" />
        <circle cx="11" cy="51" r="4" fill="var(--action)" />
        <path d="M51 10V3m6 10 6-6m-1 11 8-2" stroke="var(--accent)" />
      </>
    )}
  </svg>
);
