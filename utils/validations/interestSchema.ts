import { z } from 'zod';

export const plans = ['cloud', 'pro'] as const;
export const services = ['swagger', 'migration', 'implementation', 'enterprise'] as const;
export const topics = ['idea', 'problem', 'other', 'privacy'] as const;
export const messageLimit = 2000;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(
    z.email({ error: 'Enter a valid email address.' }).max(254, 'Use a shorter email address.')
  );
const empty = z.literal('');
const message = z
  .string()
  .trim()
  .min(3, 'Tell us a little more.')
  .max(messageLimit, 'Use 2,000 characters or fewer.')
  .refine((value) => !value.includes(String.fromCharCode(0)), 'Remove the invalid character.');
const website = empty.optional();

export const interestSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('waitlist'),
      topic: z.enum(plans),
      email,
      message: empty,
      website,
    }),
    z.strictObject({
      kind: z.literal('service'),
      topic: z.enum(services),
      email,
      message,
      website,
    }),
    z.strictObject({
      kind: z.literal('feedback'),
      topic: z.enum(topics),
      email: z.union([empty, email], { error: 'Enter a valid email address or leave it blank.' }),
      message,
      website,
    }),
  ])
  .superRefine((value, ctx) => {
    if (value.topic === 'privacy' && !value.email)
      ctx.addIssue({
        code: 'custom',
        path: ['email'],
        message: 'Include the address you want us to look up.',
      });
  });

export type Interest = z.infer<typeof interestSchema>;
export type Plan = (typeof plans)[number];
export type Service = (typeof services)[number];
export type FeedbackTopic = (typeof topics)[number];
