'use client';

import * as Dialog from '@radix-ui/react-dialog';
import Image from 'next/image';
import {PhoneCall, X} from 'lucide-react';
import type {AppMessages} from '@/i18n/messages';
import type {Locale} from '@/i18n/routing';
import {ContactLink} from '@/components/contact-link';
import {ContactRequestForm} from '@/components/contact-request-form';
import {contactPhone, contacts} from '@/config/contacts';

type MessengerContact = Exclude<
  (typeof contacts)[number],
  {readonly key: 'phone'}
>;

const messengerContacts = contacts.filter(
  (contact): contact is MessengerContact => contact.key !== 'phone'
);

type Props = {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  showLeadForm: boolean;
  copy: AppMessages['contact'];
  locale: Locale;
};

export default function ContactModal({isOpen, setIsOpen, showLeadForm, copy, locale}: Props) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="contact-dialog-overlay fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <Dialog.Content className="contact-dialog-content fixed inset-x-0 bottom-0 z-50 max-h-[calc(100dvh-0.75rem)] overflow-y-auto overscroll-contain rounded-t-3xl border border-white/10 bg-[#08111b] p-5 shadow-premium outline-none sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:w-[min(92vw,680px)] sm:rounded-2xl sm:p-6">
          <div className="sticky -top-5 z-10 -mx-5 -mt-5 mb-5 flex items-start justify-between gap-4 border-b border-white/[0.06] bg-[#08111b]/95 px-5 pb-4 pt-5 backdrop-blur-md sm:-top-6 sm:-mx-6 sm:-mt-6 sm:px-6 sm:pt-6">
            <div>
              <Dialog.Title className="text-xl font-semibold tracking-tight text-white">
                {copy.title}
              </Dialog.Title>
              <Dialog.Description className="mt-2 text-sm leading-6 text-slate-300">
                {showLeadForm ? copy.subtitle : copy.directOnlySubtitle}
              </Dialog.Description>
            </div>
            <Dialog.Close
              className="rounded-full border border-white/10 p-2 text-slate-300 transition duration-200 ease-out hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              aria-label={copy.close}
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </Dialog.Close>
          </div>

          {showLeadForm ? (
            <>
              <ContactRequestForm copy={copy.form} locale={locale} />
              <div className="my-6 h-px bg-white/10" aria-hidden="true" />
            </>
          ) : null}

          {showLeadForm ? (
            <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              {copy.directTitle}
            </p>
          ) : null}

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {messengerContacts.map((contact) => (
              <ContactLink
                key={contact.key}
                href={contact.href}
                className="group flex min-h-28 flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4 text-center transition duration-200 ease-out hover:-translate-y-0.5 hover:border-gold/50 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                aria-label={copy.options[contact.key].aria}
              >
                <Image
                  src={contact.icon}
                  alt=""
                  width={44}
                  height={44}
                  className="h-9 w-9 shrink-0 transition duration-200 group-hover:scale-105 min-[375px]:h-11 min-[375px]:w-11"
                />
                <span className="text-sm font-semibold text-white">
                  {copy.options[contact.key].label}
                </span>
              </ContactLink>
            ))}
            <ContactLink
              href={`tel:${contactPhone.international}`}
              className="col-span-3 flex min-h-14 items-center justify-center gap-3 rounded-2xl border border-gold/25 bg-gold/[0.08] px-4 py-3 text-center transition duration-200 ease-out hover:border-gold/55 hover:bg-gold/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              aria-label={copy.options.phone.aria}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold text-ink">
                <PhoneCall aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="font-semibold text-white">
                {contactPhone.display}
              </span>
            </ContactLink>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
