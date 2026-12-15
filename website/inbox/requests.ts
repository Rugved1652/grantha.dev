import { createHash, randomUUID } from 'node:crypto';
import type { Interest } from '@/utils/validations/interestSchema';
import type { Inbox } from './database';

export const windowSeconds = 10 * 60;
const maxPerEmail = 8;
const maxTotal = 300;

const reserve = async ({ sql }: Inbox, bucket: string, expires: number, limit: number) => {
  const result = await sql`INSERT INTO grantha_rate_limits (bucket, expires_at, hits)
    VALUES (${bucket}, ${expires}, 1)
    ON CONFLICT (bucket) DO UPDATE SET hits = grantha_rate_limits.hits + 1
    WHERE grantha_rate_limits.hits < ${limit}
    RETURNING hits`;
  return result.length > 0;
};

export const saveRequest = async (inbox: Inbox, request: Interest, now = new Date()) => {
  const { kind, topic, email, message } = request;
  const seconds = Math.floor(now.getTime() / 1000);
  const expires = seconds - (seconds % windowSeconds) + windowSeconds;
  const { sql } = inbox;
  // Atomic limits are shared by all instances. No IPs or request headers are retained.
  await sql`DELETE FROM grantha_rate_limits WHERE expires_at <= ${seconds}`;
  if (!(await reserve(inbox, 'all-' + expires, expires, maxTotal))) return false;
  if (email) {
    const key = createHash('sha256')
      .update(expires + '/' + email)
      .digest('hex');
    if (!(await reserve(inbox, key, expires, maxPerEmail))) return false;
  }
  // The unique index handles simultaneous joins. The public response is identical for repeats.
  await sql`INSERT INTO grantha_inbox (id, created_at, kind, topic, email, message)
    VALUES (${randomUUID()}, ${now.toISOString()}, ${kind}, ${topic}, ${email}, ${message})
    ON CONFLICT DO NOTHING`;
  return true;
};
