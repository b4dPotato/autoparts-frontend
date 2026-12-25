import {contactEventTypes, type TrackingEventType} from './contracts';

type ConversionType = typeof contactEventTypes[number];
export const adsId = 'AW-18266849083';
const legacyLabel = 'VFvmCKCq8swcELv-p4ZE';
const measurement = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;
export const gaId = measurement && /^G-[A-Z0-9]{6,20}$/.test(measurement) ? measurement : null;
const labels: Record<ConversionType, string | undefined> = {
  telegram_click: process.env.NEXT_PUBLIC_ADS_TELEGRAM_LABEL,
  viber_click: process.env.NEXT_PUBLIC_ADS_VIBER_LABEL,
  whatsapp_click: process.env.NEXT_PUBLIC_ADS_WHATSAPP_LABEL,
  phone_click: process.env.NEXT_PUBLIC_ADS_PHONE_LABEL,
  form_submit: process.env.NEXT_PUBLIC_ADS_FORM_LABEL
};

export function contactType(href: string): TrackingEventType {
  if (href.startsWith('tel:')) return 'phone_click';
  if (href.startsWith('viber:')) return 'viber_click';
  if (href.startsWith('https://t.me/')) return 'telegram_click';
  if (href.startsWith('https://wa.me/')) return 'whatsapp_click';
  return 'outbound_click';
}

type Tag = (command: 'event', name: string, params: Record<string, string>) => void;
declare global {
  interface Window {gtag?: Tag}
}

const dispatched = new Set<string>();

export function reportConversion(type: TrackingEventType, token: unknown) {
  const channel = contactEventTypes.find(item => item === type);
  if (!channel || typeof token !== 'string' ||
      !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(token)) return;

  const label = labels[channel];
  const destinations = new Set([legacyLabel]);
  if (label && /^[\w-]+$/.test(label) &&
      Object.values(labels).filter(value => value === label).length === 1) {
    destinations.add(label);
  }

  function send(name: string, params: Record<string, string>) {
    const key = token + ':' + params.send_to;
    if (dispatched.has(key)) return;
    try {
      if (!window.gtag) return;
      window.gtag('event', name, params);
      dispatched.add(key);
    } catch {
      // A blocked tag must never prevent navigation or a successful submission.
    }
  }

  for (const destination of destinations) {
    send('conversion', {send_to: adsId + '/' + destination, transaction_id: token});
  }
  if (gaId) send(channel === 'form_submit' ? 'generate_lead' : channel, {send_to: gaId});
}
