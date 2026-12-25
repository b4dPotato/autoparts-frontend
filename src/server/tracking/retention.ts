import 'server-only';

import {and, eq, lt, notExists} from 'drizzle-orm';
import {getDatabase} from '@/server/db/client';
import {sessions, trackingEvents, visitors} from '@/server/db/schema';

const DEFAULT_RETENTION_DAYS = 90;
const MINIMUM_RETENTION_DAYS = 1;
const MAXIMUM_RETENTION_DAYS = 3650;

export function getTrackingRetentionDays() {
  const value = process.env.TRACKING_RETENTION_DAYS;
  if (!value) return DEFAULT_RETENTION_DAYS;
  const days = Number(value);
  if (!Number.isInteger(days) || days < MINIMUM_RETENTION_DAYS || days > MAXIMUM_RETENTION_DAYS) {
    throw new Error('Invalid tracking retention period');
  }
  return days;
}

export async function deleteExpiredTrackingData(now = new Date()) {
  const db = getDatabase();
  const retentionDays = getTrackingRetentionDays();
  const cutoff = new Date(now.getTime() - retentionDays * 24 * 60 * 60 * 1000);

  const [deletedEvents, deletedSessions, deletedVisitors] = await db.batch([
    db
      .delete(trackingEvents)
      .where(lt(trackingEvents.createdAt, cutoff))
      .returning({id: trackingEvents.id}),
    db
      .delete(sessions)
      .where(and(lt(sessions.lastActivityAt, cutoff), notExists(
        db.select({id: trackingEvents.id}).from(trackingEvents)
          .where(eq(trackingEvents.sessionId, sessions.id))
      )))
      .returning({id: sessions.id}),
    db
      .delete(visitors)
      .where(and(lt(visitors.lastSeenAt, cutoff), notExists(
        db.select({id: sessions.id}).from(sessions).where(eq(sessions.visitorId, visitors.id))
      )))
      .returning({id: visitors.id})
  ]);

  return {
    cutoff,
    retentionDays,
    deletedEvents: deletedEvents.length,
    deletedSessions: deletedSessions.length,
    deletedVisitors: deletedVisitors.length
  };
}
