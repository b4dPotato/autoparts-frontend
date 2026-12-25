import 'server-only';

import {createHash} from 'node:crypto';
import {and, eq, gt, sql} from 'drizzle-orm';
import {getDatabase} from '../db/client';
import {adminSessions} from '../db/schema';
import {ADMIN_SESSION_TTL_SECONDS} from './session-token';

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function registerSession(token: string) {
  await getDatabase().insert(adminSessions).values({
    digest: digest(token),
    expiresAt: new Date(Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000)
  });
}

export async function touchSession(token: string) {
  const rows = await getDatabase().update(adminSessions)
    .set({lastSeenAt: sql`now()`})
    .where(and(
      eq(adminSessions.digest, digest(token)),
      gt(adminSessions.expiresAt, sql`now()`),
      gt(adminSessions.lastSeenAt, sql`now() - interval '1 hour'`)
    )).returning({expiresAt: adminSessions.expiresAt});
  return rows.length === 1;
}

export async function revokeSession(token: string) {
  await getDatabase().delete(adminSessions).where(eq(adminSessions.digest, digest(token)));
}
