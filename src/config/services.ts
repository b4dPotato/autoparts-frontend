import {locales, type Locale} from '@/i18n/routing';

export const services = {
  vin: {
    slugs: {uk: 'pidbir-za-vin', ru: 'podbor-po-vin', en: 'parts-by-vin'},
    lastModified: '2026-12-26'
  },
  used: {
    slugs: {uk: 'b-u-avtozapchastyny', ru: 'bu-avtozapchasti', en: 'used-auto-parts'},
    lastModified: '2026-12-26'
  }
};

export type Service = keyof typeof services;
export const serviceKeys = Object.keys(services) as Service[];

export function servicePath(key: Service, locale: Locale) {
  return `/${locale}/${services[key].slugs[locale]}`;
}

export function localizedPaths(key?: Service) {
  return Object.fromEntries(locales.map(locale => [
    locale, key ? servicePath(key, locale) : `/${locale}`
  ])) as Record<Locale, string>;
}
