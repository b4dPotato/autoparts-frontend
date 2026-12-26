import type {Metadata} from 'next';
import {LandingPage} from '@/components/landing-page';
import {contactPhone} from '@/config/contacts';
import {homeLanguages, siteConfig} from '@/config/site';
import {getLocaleMessages} from '@/i18n/messages';
import {isLocale, locales} from '@/i18n/routing';
import {isLeadEmailNotificationsEnabled} from '@/server/settings/feature-flags';
import {notFound} from 'next/navigation';

type PageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const messages = getLocaleMessages(locale);
  const canonical = homeLanguages[locale];

  return {
    title: messages.metadata.title,
    description: messages.metadata.description,
    alternates: {
      canonical,
      languages: homeLanguages
    },
    openGraph: {
      type: 'website',
      url: canonical,
      title: messages.metadata.ogTitle,
      description: messages.metadata.ogDescription,
      locale: `${locale}_UA`,
      alternateLocale: locales.filter(item => item !== locale).map(item => `${item}_UA`),
      images: [
        {
          url: '/assets/hero/hero-bg.png',
          width: 1672,
          height: 941,
          alt: messages.metadata.ogImageAlt
        }
      ]
    }
  };
}

export default async function Page({params}: PageProps) {
  const {locale} = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const messages = getLocaleMessages(locale);
  const showLeadForm = await getLeadFormVisibility();
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${homeLanguages[locale]}#faq`,
    inLanguage: locale,
    mainEntity: messages.faq.items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer
      }
    }))
  };
  const businessJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${homeLanguages['x-default']}#organization`,
    name: messages.header.logo,
    url: homeLanguages[locale],
    logo: `${siteConfig.url}/assets/logo/logo-full-light.png`,
    description: messages.metadata.description,
    areaServed: {
      '@type': 'Country',
      name: messages.seo.areaServed
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: messages.seo.contactType,
      telephone: contactPhone.international,
      availableLanguage: locales
    }
  };

  return (
    <>
      <LandingPage
        locale={locale}
        messages={messages}
        showLeadForm={showLeadForm}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(businessJsonLd)}}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(faqJsonLd)}}
      />
    </>
  );
}

async function getLeadFormVisibility() {
  try {
    return await isLeadEmailNotificationsEnabled();
  } catch {
    console.error(
      'Lead request form was hidden because its feature flag could not be loaded.'
    );
    return false;
  }
}
