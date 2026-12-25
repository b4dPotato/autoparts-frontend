'use server';

import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {setAdminSession} from '@/server/admin/auth';
import {verifyCredentials} from '@/server/admin/credentials';
import {consume, release} from '@/server/security/limits';
import {securityEvent} from '@/server/security/events';
import {getClientIp} from '@/server/security/client-ip';

export async function loginAction(formData: FormData) {
  const identity = getClientIp(await headers()) ?? 'unknown';
  if (!await consume('login', identity)) {
    securityEvent('login.throttled');
    redirect('/admin/login?error=rate-limited');
  }
  const password = formData.get('password');
  const code = formData.get('code');
  if (typeof password !== 'string' ||
      !await verifyCredentials(password, typeof code === 'string' ? code.trim() : '')) {
    securityEvent('login.denied');
    redirect('/admin/login?error=invalid');
  }

  await setAdminSession();
  await release('login', identity);
  securityEvent('login.success');
  redirect('/admin');
}
