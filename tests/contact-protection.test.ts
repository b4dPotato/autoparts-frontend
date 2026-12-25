import {NextRequest} from 'next/server';
import {beforeEach, describe, expect, it, vi} from 'vitest';

const controls = vi.hoisted(() => ({
  consume: vi.fn(),
  release: vi.fn(),
  findSavedRequest: vi.fn(),
  submitLead: vi.fn()
}));
vi.mock('server-only', () => ({}));
vi.mock('@/server/security/limits', () => controls);
vi.mock('@/server/leads/service', () => controls);
vi.mock('@/server/leads/repository', () => controls);
vi.mock('@/server/tracking/service', () => ({recordTrackingEvent: vi.fn()}));
import {POST} from '../src/app/api/contact/route';
import {POST as track} from '../src/app/api/tracking/event/route';

const origin = 'http://localhost:3000';
function post(website = '', client = origin, requestId?: string) {
  return POST(new NextRequest(origin + '/api/contact', {
    method: 'POST',
    headers: {'content-type': 'application/json', origin: client},
    body: JSON.stringify({
      vin: 'WVWZZZ1JZXW000001', contactValue: '000000000',
      preferredContact: 'phone', description: null, locale: 'uk', path: '/uk', website, requestId
    })
  }));
}

describe('contact protections', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    controls.consume.mockResolvedValue(true);
    controls.submitLead.mockResolvedValue({lead: {id: 'test'}, emailStatus: 'disabled'});
  });

  it('keeps the normal response and checks both limits before submission', async () => {
    const response = await post();
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ok: true, leadId: 'test', emailStatus: 'disabled'});
    expect(controls.consume.mock.calls.map(call => call[0])).toEqual(['contact', 'duplicate']);
    expect(controls.submitLead).toHaveBeenCalledOnce();
  });

  it('recovers the saved receipt without submitting again', async () => {
    const saved = {leadId: crypto.randomUUID(), conversionId: crypto.randomUUID()};
    controls.findSavedRequest.mockResolvedValueOnce(saved);
    const response = await post('', origin, crypto.randomUUID());
    expect(await response.json()).toEqual({ok: true, ...saved});
    expect(controls.submitLead).not.toHaveBeenCalled();
  });

  it('rejects a client-supplied form conversion', async () => {
    const response = await track(new NextRequest(origin + '/api/tracking/event', {
      method: 'POST',
      headers: {'content-type': 'application/json', origin},
      body: JSON.stringify({type: 'form_submit', path: '/uk'})
    }));
    expect(response.status).toBe(400);
  });

  it('rejects disallowed origins and honeypot input before submission', async () => {
    expect((await post('', 'https://other.invalid')).status).toBe(403);
    expect((await post('filled')).status).toBe(400);
    expect(controls.submitLead).not.toHaveBeenCalled();
  });

  it('does not send a second notification for a duplicate', async () => {
    controls.consume.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    expect((await post()).status).toBe(429);
    expect(controls.submitLead).not.toHaveBeenCalled();
  });
});
