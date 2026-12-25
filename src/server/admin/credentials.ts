import 'server-only';

import {createHash, timingSafeEqual} from 'node:crypto';
import {verify} from '@node-rs/argon2';
import {TOTP} from 'otpauth';
import {consume} from '../security/limits';

export function requiresOtp() {
  return Boolean(process.env.ADMIN_TOTP_SECRET);
}

export function isAdminConfigured() {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const validPassword = hash ? hash.startsWith('$argon2id$') : (process.env.ADMIN_PASSWORD?.length ?? 0) >= 12;
  return validPassword && (process.env.ADMIN_SESSION_SECRET?.length ?? 0) >= 32;
}

export async function verifyCredentials(password: string, code: string, now = Date.now()) {
  if (!isAdminConfigured() || !password || password.length > 1024) return false;
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (hash) {
    if (!await verify(hash, password)) return false;
  } else {
    // Compatibility during the one-time migration of existing installations.
    const digest = (value: string) => createHash('sha256').update(value).digest();
    if (!timingSafeEqual(digest(process.env.ADMIN_PASSWORD ?? ''), digest(password))) return false;
  }
  const secret = process.env.ADMIN_TOTP_SECRET;
  if (!secret) return true;
  if (!/^\d{6}$/.test(code)) return false;
  const otp = new TOTP({secret});
  const delta = otp.validate({token: code, timestamp: now, window: 1});
  if (delta === null) return false;
  return consume('otp', String(Math.floor(now / 30000) + delta));
}
