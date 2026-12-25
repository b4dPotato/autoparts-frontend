import type {NextRequest} from 'next/server';
import {NextResponse} from 'next/server';
import {contactRequestSchema} from '@/lib/contact/contracts';
import {submitLead} from '@/server/leads/service';
import {
  SESSION_COOKIE_NAME,
  VISITOR_COOKIE_NAME
} from '@/server/tracking/lifecycle';
import {
  assertTrackingOrigin,
  parseTrackingBody,
  TrackingRequestError
} from '@/server/tracking/request';
import {recordTrackingEvent} from '@/server/tracking/service';
import {securityEvent} from '@/server/security/events';
import {consume, release} from '@/server/security/limits';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    assertTrackingOrigin(request);
    const input = await parseTrackingBody(
      request,
      contactRequestSchema,
      'contact',
      'Invalid contact request'
    );
    if (input.website) {
      securityEvent('contact.rejected');
      throw new TrackingRequestError(400, 'Invalid contact request');
    }
    const fingerprint = JSON.stringify([input.vin, input.preferredContact,
      input.contactValue, input.description]);
    if (!await consume('duplicate', fingerprint)) {
      throw new TrackingRequestError(429, 'Please wait before submitting the same request');
    }
    const {lead, emailStatus} = await submitLead(
      input,
      {
        sessionId: request.cookies.get(SESSION_COOKIE_NAME)?.value,
        visitorId: request.cookies.get(VISITOR_COOKIE_NAME)?.value
      }
    ).catch(async error => {
      await release('duplicate', fingerprint);
      throw error;
    });
    if (lead.sessionId) {
      try {
        await recordTrackingEvent(lead.sessionId, {
          type: 'form_submit',
          path: input.path,
          targetType: 'form',
          targetId: 'contact-request-form',
          metadata: {contactMethod: input.preferredContact}
        });
      } catch (error) {
        if (process.env.NODE_ENV !== 'production') {
          console.error('Contact submission tracking failed', error);
        }
      }
    }

    return NextResponse.json(
      {ok: true, leadId: lead.id, emailStatus},
      {status: 201}
    );
  } catch (error) {
    if (error instanceof TrackingRequestError) {
      return NextResponse.json(
        {ok: false, error: error.message},
        {status: error.status}
      );
    }

    if (process.env.NODE_ENV !== 'production') {
      console.error('Contact request failed', error);
    }

    return NextResponse.json(
      {ok: false, error: 'Request could not be submitted'},
      {status: 503}
    );
  }
}
