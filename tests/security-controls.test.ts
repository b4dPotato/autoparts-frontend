import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {readFile} from 'node:fs/promises';
import {afterAll, beforeAll, describe, expect, it, vi} from 'vitest';
import {TOTP, Secret} from 'otpauth';
import {hash} from '@node-rs/argon2';

const pg = new PGlite();
const db = drizzle(pg);
vi.mock('server-only', () => ({}));
vi.mock('../src/server/db/client', () => ({getDatabase: () => ({
  insert: db.insert.bind(db), update: db.update.bind(db), delete: db.delete.bind(db),
  select: db.select.bind(db), execute: db.execute.bind(db),
  batch: async (queries: PromiseLike<unknown>[]) => {
    const results = [];
    for (const query of queries) results.push(await query);
    return results;
  }
})}));
import {consume, release} from '../src/server/security/limits';
import {registerSession, touchSession, revokeSession} from '../src/server/admin/session-store';
import {verifyCredentials} from '../src/server/admin/credentials';
import {GET} from '../src/app/api/maintenance/route';

beforeAll(async () => {
  vi.stubEnv('ADMIN_SESSION_SECRET', 'test-key'.repeat(6));
  await pg.exec(await readFile('drizzle/0007_security_controls.sql', 'utf8'));
}, 15000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await pg.close();
});

describe('database security controls', () => {
  it('only removes expired tracking data during authenticated cleanup', async () => {
    const url = 'http://localhost/api/maintenance';
    const secret = 'local-test'.repeat(4);
    vi.stubEnv('CRON_SECRET', secret);
    vi.stubEnv('TRACKING_CLEANUP_ENABLED', 'true');
    vi.stubEnv('TRACKING_RETENTION_DAYS', '90');
    expect((await GET(new Request(url))).status).toBe(401);
    await pg.exec(await readFile('drizzle/0000_shiny_lake.sql', 'utf8'));
    await pg.exec(`
      insert into tracking_visitors (id, last_seen_at) values
        (gen_random_uuid(), now() - interval '100 days'), (gen_random_uuid(), now());
      insert into tracking_sessions (id, visitor_id, landing_page, last_activity_at)
        select gen_random_uuid(), id, '/uk', last_seen_at from tracking_visitors;
      insert into tracking_events (id, session_id, type, path, created_at)
        select gen_random_uuid(), id, 'page_view', '/uk', last_activity_at from tracking_sessions;
    `);
    const response = await GET(new Request(url, {headers: {authorization: 'Bearer ' + secret}}));
    expect(response.status).toBe(204);
    for (const table of ['tracking_visitors', 'tracking_sessions', 'tracking_events']) {
      expect((await pg.query('select 1 from ' + table)).rows).toHaveLength(1);
    }
  });

  it('reserves attempts atomically, releases on success and expires', async () => {
    const tries = await Promise.all(Array.from({length: 8}, () => consume('login', 'test')));
    expect(tries.filter(Boolean)).toHaveLength(5);
    await release('login', 'test');
    expect(await consume('login', 'test')).toBe(true);
    expect(await consume('duplicate', 'test')).toBe(true);
    expect(await consume('duplicate', 'test')).toBe(false);
    await pg.exec("update security_limits set expires_at = now() - interval '1 second'");
    expect(await consume('duplicate', 'test')).toBe(true);
  });

  it('honors server-side logout and inactivity', async () => {
    await registerSession('first');
    expect(await touchSession('first')).toBe(true);
    await revokeSession('first');
    expect(await touchSession('first')).toBe(false);
    await registerSession('second');
    await pg.exec("update admin_sessions set last_seen_at = now() - interval '61 minutes'");
    expect(await touchSession('second')).toBe(false);
  });

  it('requires the configured second factor and consumes each code once', async () => {
    const password = 'local-test-credential';
    const secret = new Secret({size: 20});
    const code = new TOTP({secret}).generate();
    vi.stubEnv('ADMIN_PASSWORD_HASH', await hash(password));
    vi.stubEnv('ADMIN_PASSWORD', 'legacy-test-credential');
    vi.stubEnv('ADMIN_TOTP_SECRET', secret.base32);
    expect(await verifyCredentials('legacy-test-credential', code)).toBe(false);
    expect(await verifyCredentials(password, '')).toBe(false);
    expect(await verifyCredentials(password, code)).toBe(true);
    expect(await verifyCredentials(password, code)).toBe(false);
  });
});
