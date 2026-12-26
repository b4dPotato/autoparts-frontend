import type {ReactNode} from "react";
import Image from "next/image";
import { PhoneCall } from "lucide-react";
import { localizedPaths, type Service } from "@/config/services";
import { ContactProvider, ContactTrigger } from "@/components/contact-dialog";
import { ContactLink } from "@/components/contact-link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SmoothScrollLink } from "@/components/smooth-scroll-link";
import { businessInfo } from "@/config/business";
import { contacts } from "@/config/contacts";
import { locales, type Locale } from "@/i18n/routing";
import type { AppMessages } from "@/i18n/messages";

export type LandingPageProps = {
  locale: Locale;
  messages: AppMessages;
  showLeadForm: boolean;
};

type LocalizedContentProps = Pick<LandingPageProps, "locale" | "messages"> & {paths: Record<Locale, string>};

const brandLogo = "/assets/logo/logo-full-dark-transparent.png";

export function LandingFrame({locale, messages, showLeadForm, service, children}: LandingPageProps & {service?: Service; children: ReactNode}) {
  const paths = localizedPaths(service);
  const nav = messages.header.nav
    .filter(item => item.href !== "#delivery")
    .map(item => service ? {...item, href: `/${locale}${item.href}`} : item);
  const t = {...messages, header: {...messages.header, nav}};
  return (
    <ContactProvider locale={locale} copy={t.contact} showLeadForm={showLeadForm}>
      <div className="mobile-contact-bar-space min-h-screen overflow-hidden bg-ink text-white">
        <Header locale={locale} messages={t} paths={paths} />
        <main>{children}</main>
        <Footer locale={locale} messages={t} paths={paths} />
        <MobileContactBar messages={t} />
      </div>
    </ContactProvider>
  );
}

function Header({ locale, messages, paths }: LocalizedContentProps) {
  return (
    <header className="scroll-lock-compensated fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#05080d]/82 shadow-[0_18px_60px_rgba(0,0,0,0.22)] backdrop-blur-md">
      <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-5 sm:px-6 lg:px-8">
        <a
          href={`/${locale}`}
          data-track="navigation_click"
          data-track-label="header-logo"
          className="flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          aria-label={messages.header.logoAria}
        >
          <Image
            src={brandLogo}
            alt=""
            width={210}
            height={52}
            loading="eager"
            sizes="clamp(150px, 16vw, 210px)"
            style={{ width: "clamp(150px, 16vw, 210px)", height: "auto" }}
            className="object-contain"
          />
        </a>

        <nav
          className="hidden items-center gap-7 text-sm font-medium text-slate-200 lg:flex"
          aria-label={messages.header.navAria}
        >
          {messages.header.nav.map((item) => (
              <SmoothScrollLink
                key={item.href}
                href={item.href}
                data-track={item.href.startsWith("#") ? undefined : "navigation_click"}
                className="transition duration-200 ease-out hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                {item.label}
              </SmoothScrollLink>
            ))}
        </nav>

        <div className="flex items-center gap-3">
          <LanguageSwitcher
            key={locale}
            paths={paths}
            ariaLabel={messages.header.languageAria}
            locale={locale}
          />
          <ContactTrigger className="hidden rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors duration-200 ease-out hover:bg-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold md:inline-flex">
            {messages.header.cta}
          </ContactTrigger>
        </div>
      </div>
    </header>
  );
}

function MobileContactBar({ messages }: { messages: AppMessages }) {
  const directContactKeys = ["phone", "viber", "telegram", "whatsapp"] as const;

  return (
    <nav
      className="mobile-contact-bar fixed inset-x-2 z-40 grid grid-cols-4 rounded-2xl border border-white/10 bg-[#05080d]/88 px-2 py-2 shadow-[0_18px_60px_rgba(0,0,0,0.3)] backdrop-blur-md md:hidden"
      aria-label={messages.mobileContact.aria}
    >
      {directContactKeys.map((key) => {
        const contact = contacts.find((item) => item.key === key);

        if (!contact) {
          return null;
        }

        return (
          <ContactLink
            key={key}
            href={contact.href}
            className="flex min-h-16 min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl px-0.5 py-1 text-center text-[11px] font-semibold leading-none text-slate-200 transition-colors duration-200 hover:bg-white/[0.06] hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
            aria-label={messages.contact.options[key].aria}
          >
            {contact.icon ? (
              <Image
                src={contact.icon}
                alt=""
                width={30}
                height={30}
                className="h-[30px] w-[30px] shrink-0"
              />
            ) : (
              <PhoneCall aria-hidden="true" className="h-[30px] w-[30px] text-gold" />
            )}
            <span className="max-w-full truncate px-0.5">
              {messages.mobileContact.labels[key]}
            </span>
          </ContactLink>
        );
      })}
    </nav>
  );
}

function Footer({ locale, messages, paths }: LocalizedContentProps) {
  return (
    <footer className="border-t border-white/10 px-5 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.1fr_0.9fr_0.9fr_0.9fr]">
        <div>
          <div className="flex items-center gap-3">
            <Image
              src={brandLogo}
              alt={messages.header.logo}
              width={220}
              height={55}
              sizes="220px"
              className="object-contain"
            />
          </div>
          <p className="mt-5 max-w-sm text-sm leading-6 text-slate-400">
            {messages.footer.description}
          </p>
          <address className="mt-5 max-w-sm border-l border-white/10 pl-3 text-xs not-italic leading-5 text-slate-500 sm:mt-6">
            <span className="block text-slate-400">
              {messages.footer.business.owner}
            </span>
            <span className="block">
              {messages.footer.business.taxIdLabel}: {businessInfo.taxId}
            </span>
            <span className="block">
              {messages.footer.business.phoneLabel}:{" "}
              <ContactLink
                href={`tel:${businessInfo.phone.international}`}
                className="rounded-sm underline decoration-white/20 underline-offset-2 transition duration-200 hover:text-gold hover:decoration-gold/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                {businessInfo.phone.display}
              </ContactLink>
            </span>
          </address>
        </div>
        <FooterList
          title={messages.footer.navTitle}
          items={messages.header.nav}
        />
        <FooterList
          title={messages.footer.languageTitle}
          items={locales.map((item) => ({
            label: messages.footer.languages[item],
            href: paths[item],
          }))}
          currentHref={paths[locale]}
        />
        <div>
          <h2 className="text-sm font-semibold text-white">
            {messages.footer.contactsTitle}
          </h2>
          <div className="mt-4 grid gap-2 text-sm text-slate-400">
            {contacts.map((contact) => (
              <ContactLink
                key={contact.key}
                href={contact.href}
                className="transition duration-200 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                {messages.contact.options[contact.key].label}
              </ContactLink>
            ))}
          </div>
        </div>
      </div>
      <p className="mx-auto mt-10 max-w-7xl text-sm text-slate-500">
        {messages.footer.copyright}
      </p>
    </footer>
  );
}

function FooterList({
  title,
  items,
  currentHref,
}: {
  title: string;
  items: Array<{ label: string; href: string }>;
  currentHref?: string;
}) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      <div className="mt-4 grid gap-2 text-sm text-slate-400">
        {items.map((item) =>
          item.href.startsWith("#") ? (
            <SmoothScrollLink
              key={`${item.href}-${item.label}`}
              href={item.href}
              aria-current={item.href === currentHref ? "page" : undefined}
              className="transition duration-200 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              {item.label}
            </SmoothScrollLink>
          ) : (
            <a
              key={`${item.href}-${item.label}`}
              href={item.href}
              data-track="navigation_click"
              data-track-label={item.label}
              aria-current={item.href === currentHref ? "page" : undefined}
              className="transition duration-200 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              {item.label}
            </a>
          ),
        )}
      </div>
    </div>
  );
}
