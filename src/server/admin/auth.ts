import 'server-only';

import {createHmac} from 'node:crypto';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {isAdminConfigured} from './credentials';
import {registerSession, revokeSession, touchSession} from './session-store';
import {ADMIN_SESSION_TTL_SECONDS, createAdminSessionToken, verifyAdminSessionToken} from './session-token';
import {securityEvent} from '../security/events';
import {consume} from '../security/limits';

export const ADMIN_COOKIE_NAME = 'ap_admin_session';
export const ADMIN_COOKIE_PATH = '/admin';

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'strict' as const,
    secure: process.env.NODE_ENV === 'production',
    path: ADMIN_COOKIE_PATH,
    maxAge
  };
}

// Credential changes invalidate existing cookies, including after MFA enrollment.
function signingKey() {
  return createHmac('sha256', process.env.ADMIN_SESSION_SECRET!)
    .update(JSON.stringify([process.env.ADMIN_PASSWORD_HASH || process.env.ADMIN_PASSWORD,
      process.env.ADMIN_TOTP_SECRET])).digest('hex');
}

export async function isAdminAuthenticated() {
  if (!isAdminConfigured()) return false;
  const token = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;
  if (!token || !verifyAdminSessionToken(token, signingKey())) return false;
  return touchSession(token);
}

export async function requireAdminSession() {
  if (!(await isAdminAuthenticated())) redirect('/admin/login');
}

export async function limitAdminMutation() {
  const token = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;
  if (!token || !await consume('mutation', token)) throw new Error('Request limit reached');
}

export async function setAdminSession() {
  if (!isAdminConfigured()) throw new Error('Admin authentication is not configured');
  const token = createAdminSessionToken(signingKey());
  await registerSession(token);
  (await cookies()).set(ADMIN_COOKIE_NAME, token, cookieOptions(ADMIN_SESSION_TTL_SECONDS));
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (token) await revokeSession(token);
  cookieStore.set(ADMIN_COOKIE_NAME, '', {...cookieOptions(0), expires: new Date(0)});
  securityEvent('logout');
}
