import {defaultLocale, locales} from '@/i18n/routing';

export const siteConfig = {
  name: 'AutoParts Ukraine',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://autoparts.in.ua').replace(/\/+$/, '')
};

export const homeLanguages = Object.fromEntries([
  ...locales.map(locale => [locale, `${siteConfig.url}/${locale}`]),
  ['x-default', `${siteConfig.url}/${defaultLocale}`]
]);
