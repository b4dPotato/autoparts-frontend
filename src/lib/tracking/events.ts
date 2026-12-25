export const trackingEventTypes = [
  'page_view',
  'promotion_impression',
  'promotion_details_open',
  'contact_open',
  'phone_click',
  'telegram_click',
  'viber_click',
  'whatsapp_click',
  'form_submit',
  'navigation_click',
  'outbound_click'
] as const;

export type TrackingEventType = (typeof trackingEventTypes)[number];

export const directContactEventTypes = [
  'phone_click',
  'telegram_click',
  'viber_click',
  'whatsapp_click'
] as const satisfies readonly TrackingEventType[];

export const contactEventTypes = [
  ...directContactEventTypes,
  'form_submit'
] as const satisfies readonly TrackingEventType[];
