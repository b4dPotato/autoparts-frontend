import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {ServiceLanding} from '@/components/service-landing';
import {getLeadFormVisibility} from '@/server/settings/feature-flags';
import {getLocaleMessages} from '@/i18n/messages';
import {serviceMessages} from '@/i18n/services';
import {isLocale, locales} from '@/i18n/routing';
import {localizedPaths, serviceKeys, services} from '@/config/services';
import {homeLanguages, languageUrls, siteConfig} from '@/config/site';

type Params = {locale: string; service: string};
type Props = {params: Promise<Params>};

export const dynamicParams = false;

export function generateStaticParams({params}: {params: {locale: string}}) {
  const {locale} = params;
  if (!isLocale(locale)) return [];
  return serviceKeys.map(key => ({service: services[key].slugs[locale]}));
}

function resolvePage({locale, service}: Params) {
  if (!isLocale(locale)) notFound();
  const key = serviceKeys.find(item => services[item].slugs[locale] === service);
  if (!key) notFound();
  const languages = languageUrls(localizedPaths(key));
  const copy = serviceMessages[locale][key];
  return {locale, key, copy, languages, canonical: languages[locale]};
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {copy, locale, languages, canonical} = resolvePage(await params);
  const {title, description} = copy;
  return {
    title, description,
    alternates: {canonical, languages},
    openGraph: {
      type: 'website', title, description, url: canonical,
      locale: `${locale}_UA`,
      alternateLocale: locales.filter(item => item !== locale).map(item => `${item}_UA`),
      images: [{url: '/assets/hero/hero-bg.png', width: 1672, height: 941, alt: getLocaleMessages(locale).metadata.ogImageAlt}]
    }
  };
}

export default async function Page({params}: Props) {
  const {copy, locale, key, canonical} = resolvePage(await params);
  const messages = getLocaleMessages(locale);
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service', '@id': canonical + '#service',
        name: copy.heading, description: copy.intro, url: canonical,
        areaServed: {'@type': 'Country', name: messages.seo.areaServed},
        provider: {
          '@type': 'Organization', '@id': homeLanguages['x-default'] + '#organization',
          name: messages.header.logo, url: homeLanguages[locale],
          logo: siteConfig.url + '/assets/logo/logo-full-light.png'
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {'@type': 'ListItem', position: 1, name: serviceMessages[locale].home, item: homeLanguages[locale]},
          {'@type': 'ListItem', position: 2, name: copy.label, item: canonical}
        ]
      }
    ]
  };
  return (
    <>
      <ServiceLanding locale={locale} service={key} messages={messages} showLeadForm={await getLeadFormVisibility()} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(schema).replace(/</g, '\\u003c')}} />
    </>
  );
}
