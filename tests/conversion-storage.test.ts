import {readdir, readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {afterAll, beforeAll, expect, it, vi} from 'vitest';
import {recordTrackingEvent, resolveTrackingSession} from '../src/server/tracking/service';
import {getTrackingDashboardData} from '../src/server/tracking/repository';
import {createLead, findSavedRequest} from '../src/server/leads/repository';

vi.mock('server-only', () => ({}));
vi.mock('@/server/db/client', () => ({getDatabase: () => database}));
const pg = new PGlite();
const database = Object.assign(drizzle(pg), {
  async batch(queries: PromiseLike<unknown>[]) {
    const results = [];
    for (const query of queries) results.push(await query);
    return results;
  }
});

beforeAll(async () => {
  for (const file of (await readdir('drizzle')).filter(name => name.endsWith('.sql')).sort()) {
    await pg.exec(await readFile('drizzle/' + file, 'utf8'));
  }
}, 30000);
afterAll(async () => {await pg.close();});

function session() {
  return resolveTrackingSession(undefined, undefined, {landingPage: '/uk', gclid: 'same'},
    {ip: null, userAgent: 'Headless test', acceptLanguage: null});
}

it('keeps concurrent clicks, claims once per channel and resets on a new session', async () => {
  const first = await session();
  const click = {type: 'telegram_click', path: '/uk'} as const;
  const results = await Promise.all(Array.from({length: 5}, () => recordTrackingEvent(first.sessionId, click)));
  expect(results.filter(result => result && result.conversionId)).toHaveLength(1);
  expect(await recordTrackingEvent(first.sessionId, {...click, type: 'viber_click'}))
    .toMatchObject({conversionId: expect.any(String)});
  expect(await recordTrackingEvent(first.sessionId, {...click, type: 'contact_open'}))
    .toMatchObject({conversionId: undefined});
  expect(await recordTrackingEvent((await session()).sessionId, click))
    .toMatchObject({conversionId: expect.any(String)});
  const data = await getTrackingDashboardData();
  expect(data.summary).toMatchObject({convertedSessions: 2, suspected: 2, repeatIds: 1,
    contactsByType: {telegram_click: 6}, unique: {telegram_click: 2}});
  expect(data.multiChannel).toBe(1);
  expect(data.sources[0].converted).toBe(2);
});

it('ties one form event to each stored request, including retries and missing cookies', async () => {
  const cookies = await session();
  const input = {vin: 'WVWZZZ1JZXW000001', preferredContact: 'phone', contactValue: '000000000',
    description: null, locale: 'uk', path: '/uk', requestId: crypto.randomUUID()} as const;
  const lead = await createLead(input, cookies);
  expect(await findSavedRequest(input)).toMatchObject({leadId: lead.id, conversionId: lead.conversionId});
  expect(await findSavedRequest({...input, description: 'different'})).toBeUndefined();
  await expect(createLead(input, cookies)).rejects.toThrow();
  await createLead({...input, requestId: crypto.randomUUID()}, cookies);
  await createLead({...input, requestId: crypto.randomUUID()}, {});
  const data = await getTrackingDashboardData();
  expect(data).toMatchObject({saved: 3, unlinked: 1,
    summary: {contactsByType: {form_submit: 2}, unique: {form_submit: 1}}});
});
