import createMiddleware from 'next-intl/middleware';
import {defaultLocale, locales} from './i18n/routing';

export default createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always',
  // HTML and sitemap supply hreflang, including a non-redirecting x-default.
  alternateLinks: false
});

export const config = {
  matcher: ['/(uk|ru|en)/:path*']
};
