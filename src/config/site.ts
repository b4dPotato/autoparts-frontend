import {defaultLocale, locales, type Locale} from '@/i18n/routing';
import {localizedPaths} from './services';

export const siteConfig = {
  name: 'AutoParts Ukraine',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://autoparts.in.ua').replace(/\/+$/, '')
};

export function languageUrls(paths: Record<Locale, string>): Record<string, string> {
  return Object.fromEntries([
    ...locales.map(locale => [locale, siteConfig.url + paths[locale]]),
    ['x-default', siteConfig.url + paths[defaultLocale]]
  ]);
}

export const homeLanguages = languageUrls(localizedPaths());
