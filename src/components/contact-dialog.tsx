'use client';

import dynamic from 'next/dynamic';
import {
  createContext,
  type ButtonHTMLAttributes,
  type ReactNode,
  useContext,
  useState
} from 'react';
import type {AppMessages} from '@/i18n/messages';
import type {Locale} from '@/i18n/routing';
import {trackElementEvent} from '@/lib/tracking/client';

type ContactContextValue = {
  open: () => void;
};

const loadContact = () => import('./contact-modal');
const ContactModal = dynamic(loadContact, {ssr: false});
const ContactContext = createContext<ContactContextValue | null>(null);

type ContactProviderProps = {
  children: ReactNode;
  showLeadForm: boolean;
  copy: AppMessages['contact'];
  locale: Locale;
};

export function ContactProvider({children, ...props}: ContactProviderProps) {
  // Keep the dialog mounted after first use for Radix exit animation and focus return.
  const [isOpen, setIsOpen] = useState<boolean | null>(null);
  return (
    <ContactContext.Provider value={{open: () => setIsOpen(true)}}>
      {children}
      {isOpen !== null && <ContactModal {...props} isOpen={isOpen} setIsOpen={setIsOpen} />}
    </ContactContext.Provider>
  );
}

type ContactTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
};

export function ContactTrigger({
  children,
  onClick,
  type = 'button',
  ...props
}: ContactTriggerProps) {
  const context = useContext(ContactContext);

  function openContact() {
    context?.open();
  }

  return (
    <button
      onPointerEnter={() => void loadContact()}
      onFocus={() => void loadContact()}
      {...props}
      type={type}
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented) {
          trackElementEvent('contact_open', event.currentTarget);
          openContact();
        }
      }}
    >
      {children}
    </button>
  );
}
