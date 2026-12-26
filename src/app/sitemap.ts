import type {MetadataRoute} from 'next';
import {homeLanguages} from '@/config/site';
import {locales} from '@/i18n/routing';

export const dynamic = 'force-static';

// Update when homepage copy, links or structured data change, never on a rebuild.
const homeLastModified = '2026-12-26';

export default function sitemap(): MetadataRoute.Sitemap {
  return locales.map((locale) => ({
    url: homeLanguages[locale],
    lastModified: homeLastModified,
    alternates: {languages: homeLanguages}
  }));
}
