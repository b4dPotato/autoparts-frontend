import Image from 'next/image';
import {ArrowRight, Camera, ScanLine} from 'lucide-react';
import {servicePath, type Service} from '@/config/services';
import {serviceMessages} from '@/i18n/services';
import {ContactTrigger} from './contact-dialog';
import {ContactRequestForm} from './contact-request-form';
import {FaqAccordionItem} from './faq-accordion-item';
import {LandingFrame, type LandingPageProps} from './landing-frame';
import {SmoothScrollLink} from './smooth-scroll-link';

const primary = 'cta-pulse-glow inline-flex items-center gap-3 rounded-full bg-gold px-6 py-4 font-semibold text-ink hover:bg-[#ffd06d]';
const heading = 'text-3xl font-semibold tracking-tight sm:text-4xl';
const label = 'text-xs font-semibold uppercase tracking-[0.16em] text-gold';

export function ServiceLanding(props: LandingPageProps & {service: Service}) {
  const {locale, service, showLeadForm, messages} = props;
  const text = serviceMessages[locale];
  const copy = text[service];
  const related = service === 'vin' ? 'used' : 'vin';
  const Icon = service === 'vin' ? ScanLine : Camera;

  return (
    <LandingFrame {...props}>
      <section className="relative isolate border-b border-white/10 px-5 pb-14 pt-28 sm:px-6 lg:px-8 lg:pb-24 lg:pt-36">
        <Image src="/assets/hero/hero-bg.png" fill alt="" sizes="100vw" loading="eager"
          fetchPriority="high" className="-z-20 object-cover object-center" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/90 to-ink/60" />
        <div className="mx-auto max-w-7xl">
          <nav className="flex items-center gap-3 text-sm text-slate-300">
            <a data-track="navigation_click" href={`/${locale}`} className="hover:text-gold">{text.home}</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-gold">{copy.label}</span>
          </nav>
          <div className="mt-9 grid items-end gap-10 lg:mt-16 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
            <div>
              <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">{copy.heading}</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-200 sm:text-lg">{copy.intro}</p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                {showLeadForm && (
                  <SmoothScrollLink href="#vin-request-form" className={primary}>
                    {copy.cta}<ArrowRight size={18} aria-hidden="true" />
                  </SmoothScrollLink>
                )}
                <ContactTrigger className={showLeadForm ? 'rounded-full border border-white/30 px-6 py-3.5 font-semibold hover:border-gold' : primary}>
                  {text.ask}
                </ContactTrigger>
              </div>
            </div>
            <aside className="rounded-3xl border border-gold/25 bg-ink/90 p-6 shadow-premium sm:p-8">
              <p className={`flex items-center gap-3 ${label}`}><Icon aria-hidden="true" />{text.example}</p>
              <p className="mt-5 text-lg leading-8 text-slate-100">{copy.sample}</p>
            </aside>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:px-8 lg:py-20">
        <section>
          <h2 className={heading}>{copy.guide}</h2>
          <ol className="mt-8 grid gap-4 lg:grid-cols-3">
            {copy.steps.map((step, index) => (
              <li key={step.title} className="rounded-2xl border border-white/10 bg-[#080e16] p-6">
                <span aria-hidden="true" className={label}>0{index + 1}</span>
                <h3 className="mt-3 text-xl font-semibold">{step.title}</h3>
                <p className="mt-3 leading-7 text-slate-300">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
        {showLeadForm && (
          <section id="vin-request-form" className="mt-14 grid scroll-mt-24 gap-8 rounded-3xl border border-gold/25 bg-gold/[0.055] p-5 sm:p-8 lg:grid-cols-[0.8fr_1.2fr] lg:p-10">
            <div>
              <h2 className={heading}>{copy.form}</h2>
              <p className="mt-4 leading-7 text-slate-300">{copy.hint}</p>
            </div>
            <ContactRequestForm locale={locale} idPrefix="inline-contact" copy={{...messages.contact.form, descriptionPlaceholder: copy.placeholder}} />
          </section>
        )}
        <section id="faq" className="my-16 grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className={heading}>{text.faq}</h2>
          <div className="grid gap-3">
            {copy.questions.map(item => <FaqAccordionItem key={item.question} {...item} />)}
          </div>
        </section>
        <div className="flex flex-wrap items-center justify-between gap-6 border-t border-white/10 pt-8">
          <div>
            <p className="text-slate-300">{copy.related}</p>
            <a data-track="navigation_click" href={servicePath(related, locale)} className="mt-2 inline-flex items-center gap-2 font-semibold text-gold hover:underline">
              {text[related].label}<ArrowRight size={18} aria-hidden="true" />
            </a>
          </div>
          <ContactTrigger className={primary}>{text.ask}</ContactTrigger>
        </div>
      </div>
    </LandingFrame>
  );
}
