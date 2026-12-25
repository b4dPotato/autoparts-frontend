import 'server-only';

import {createHmac} from 'node:crypto';
import {eq, sql} from 'drizzle-orm';
import {getDatabase} from '../db/client';
import {securityLimits} from '../db/schema';
import {securityEvent} from './events';

const policies = {
  login: {maximum: 5, seconds: 900},
  mutation: {maximum: 60, seconds: 60},
  otp: {maximum: 1, seconds: 120},
  contact: {maximum: 6, seconds: 600},
  duplicate: {maximum: 1, seconds: 60},
  session: {maximum: 60, seconds: 60},
  heartbeat: {maximum: 180, seconds: 60},
  event: {maximum: 240, seconds: 60}
};

type Scope = keyof typeof policies;

export function limitKey(scope: Scope, identity: string) {
  const secret = process.env.RATE_LIMIT_SECRET || process.env.ADMIN_SESSION_SECRET ||
    process.env.RUNTIME_DATABASE_URL || process.env.DATABASE_URL;
  if (!secret || secret.length < 32) throw new Error('Rate limiting is not configured');
  return createHmac('sha256', secret).update(JSON.stringify([scope, identity])).digest('hex');
}

// One atomic, bounded write even when several functions start at once.
export async function consume(scope: Scope, identity: string) {
  const {maximum, seconds} = policies[scope];
  const key = limitKey(scope, identity);
  const expiry = sql`now() + ${seconds} * interval '1 second'`;
  const expired = sql`${securityLimits.expiresAt} <= now()`;
  const rows = await getDatabase().insert(securityLimits)
    .values({key, hits: 1, expiresAt: expiry})
    .onConflictDoUpdate({
      target: securityLimits.key,
      set: {
        hits: sql`case when ${expired} then 1 else ${securityLimits.hits} + 1 end`,
        expiresAt: sql`case when ${expired} then ${expiry} else ${securityLimits.expiresAt} end`
      },
      setWhere: sql`${expired} or ${securityLimits.hits} < ${maximum}`
    }).returning({hits: securityLimits.hits});
  if (!rows.length) securityEvent('limit.reached');
  return rows.length > 0;
}

export async function release(scope: 'login' | 'duplicate', identity: string) {
  await getDatabase().delete(securityLimits).where(eq(securityLimits.key, limitKey(scope, identity)));
}
