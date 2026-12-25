import {isIP} from 'node:net';

export function getClientIp(headers: Pick<Headers, 'get'>) {
  const forwarded = headers.get('x-vercel-forwarded-for') ??
    headers.get('x-forwarded-for') ?? headers.get('x-real-ip');
  const ip = forwarded?.split(',')[0]?.trim();
  return ip && isIP(ip) ? ip : null;
}
