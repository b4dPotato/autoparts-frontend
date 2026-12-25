import {timingSafeEqual} from 'node:crypto';
import {sql} from 'drizzle-orm';
import {getDatabase} from '@/server/db/client';
import {deleteExpiredTrackingData} from '@/server/tracking/retention';
import {securityEvent} from '@/server/security/events';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const supplied = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  if (!secret || secret.length < 32 || supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected)) {
    return new Response(null, {status: 401});
  }

  try {
    const db = getDatabase();
    await db.execute(sql`delete from security_limits where expires_at <= now()`);
    await db.execute(sql`delete from admin_sessions where expires_at <= now()
      or last_seen_at <= now() - interval '1 hour'`);
    if (process.env.TRACKING_CLEANUP_ENABLED === 'true') {
      await deleteExpiredTrackingData();
    }
    securityEvent('maintenance.completed');
    return new Response(null, {status: 204});
  } catch {
    securityEvent('maintenance.failed');
    return new Response(null, {status: 503});
  }
}
