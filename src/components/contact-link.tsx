'use client';

import {
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode
} from 'react';
import {trackElementEvent} from '@/lib/tracking/client';
import {contactType, reportConversion} from '@/lib/tracking/conversions';

type ContactLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  children: ReactNode;
};

export function ContactLink({
  href,
  children,
  onClick,
  ...props
}: ContactLinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented) return;

    const type = contactType(href);
    const result = trackElementEvent(type, event.currentTarget);
    if (type === 'outbound_click') return;

    const delivery = result.then(async response => {
      if (response) reportConversion(type, (await response.json()).conversionId);
    }).catch(() => undefined);

    // Keep native app links, modifier keys and new tabs under browser control.
    if (!href.startsWith('https:') || event.currentTarget.target === '_blank' ||
        event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    void Promise.race([delivery, new Promise(resolve => setTimeout(resolve, 900))])
      .then(() => window.location.assign(href));
  }

  return (
    <a href={href} onClick={handleClick} {...props}>
      {children}
    </a>
  );
}
