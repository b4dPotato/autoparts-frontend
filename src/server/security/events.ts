import 'server-only';

type Event =
  | 'login.denied' | 'login.success' | 'login.throttled' | 'logout'
  | 'lead.deleted' | 'notifications.changed' | 'promotion.changed'
  | 'contact.rejected' | 'limit.reached' | 'maintenance.completed'
  | 'maintenance.failed' | 'control.unavailable';

// Only allow fixed event names. No request, credential or lead data in logs.
export function securityEvent(event: Event) {
  console.info(JSON.stringify({category: 'security', event}));
}
