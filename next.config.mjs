import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['192.168.1.101', '192.168.1.102'],
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Intermediate widths for high-DPR logos and two-column mobile cards.
    imageSizes: [32, 48, 64, 96, 128, 160, 192, 256, 320, 384, 512],
  },
  serverExternalPackages: ['@node-rs/argon2'],
  async redirects() {
    // Only homepage aliases have equivalent content. Keep retired products as 404s.
    return ['/', '/index.html', '/ua'].map(source => ({
      source, destination: '/uk', permanent: true
    }));
  },
  async headers() {
    const policy = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.googleadservices.com https://*.doubleclick.net https://www.google.com",
      "frame-src 'self' https://www.googletagmanager.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "object-src 'none'",
      "form-action 'self'"
    ].join('; ');
    return [{
      source: '/:path*',
      headers: [
        {key: 'X-Content-Type-Options', value: 'nosniff'},
        {key: 'X-Frame-Options', value: 'DENY'},
        {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
        {key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()'},
        {key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'"},
        {key: 'Content-Security-Policy-Report-Only', value: policy}
      ]
    }];
  },
};

export default withNextIntl(nextConfig);
