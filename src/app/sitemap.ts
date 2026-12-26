import type {MetadataRoute} from 'next';
import {languageUrls} from '@/config/site';
import {localizedPaths, serviceKeys, services} from '@/config/services';
import {locales} from '@/i18n/routing';

export const dynamic = 'force-static';

// Update when homepage copy, links or structured data change, never on a rebuild.
const homeLastModified = '2026-12-26';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    {paths: localizedPaths(), lastModified: homeLastModified},
    ...serviceKeys.map(key => ({paths: localizedPaths(key), lastModified: services[key].lastModified}))
  ];
  return pages.flatMap(({paths, lastModified}) => {
    const languages = languageUrls(paths);
    return locales.map(locale => ({url: languages[locale], lastModified, alternates: {languages}}));
  });
}
