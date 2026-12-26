import {chromium, expect} from '@playwright/test';

const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
const site = 'https://autoparts.in.ua';
const languages = {uk: site + '/uk', ru: site + '/ru', en: site + '/en', 'x-default': site + '/uk'};
const query = '?gclid=test%2B1&gbraid=b&wbraid=w&utm_source=google&utm_campaign=a%26b&extra=1&extra=2';
const browser = await chromium.launch({channel: 'chrome'});
try {
  const page = await browser.newPage({baseURL, locale: 'ru-UA'});
  const api = page.request;
  const sessions = [];
  await page.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== new URL(baseURL).origin) return route.abort();
    if (url.pathname.startsWith('/api/')) {
      if (url.pathname === '/api/tracking/session') sessions.push(request.postDataJSON());
      return route.fulfill({json: {ok: true, created: false}});
    }
    return request.method() === 'GET' ? route.continue() : route.abort();
  });

  for (const path of ['/', '/ua', '/index.html', '/uk/']) {
    const response = await api.get(path + query, {
      maxRedirects: 0, headers: {'accept-language': 'en', cookie: 'NEXT_LOCALE=ru'}
    });
    expect(response.status(), path).toBe(308);
    const target = new URL(response.headers().location, baseURL);
    expect(target.origin + target.pathname).toBe(new URL('/uk', baseURL).href);
    expect([...target.searchParams]).toEqual([...new URLSearchParams(query)]);
  }
  for (const path of ['/404.html', '/uk/missing', '/p966212134-toyota-8954360050.html']) {
    expect((await api.get(path, {maxRedirects: 0})).status(), path).toBe(404);
  }
  expect(await (await api.get('/robots.txt')).text()).toContain('Sitemap: ' + site + '/sitemap.xml');
  const xml = await (await api.get('/sitemap.xml')).text();
  const entries = await page.evaluate(source => {
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    return [...doc.querySelectorAll('url')].map(entry => ({
      url: entry.querySelector('loc').textContent,
      date: entry.querySelector('lastmod').textContent,
      languages: Object.fromEntries([...entry.querySelectorAll('[hreflang]')].map(el =>
        [el.getAttribute('hreflang'), el.getAttribute('href')]))
    }));
  }, xml);
  expect(entries).toHaveLength(3);
  for (const locale of ['uk', 'ru', 'en']) {
    const url = languages[locale];
    expect(entries).toContainEqual({url, languages, date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)});
    const response = await page.goto('/' + locale + query, {waitUntil: 'networkidle'});
    expect(response.status()).toBe(200);
    expect(response.headers().link ?? '').not.toContain('hreflang');
    expect(response.headers()['x-robots-tag'] ?? '').not.toContain('noindex');
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('meta[name=robots][content*=noindex]')).toHaveCount(0);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', url);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url);
    await expect(page.locator('link[hreflang]')).toHaveCount(4);
    for (const [lang, href] of Object.entries(languages)) {
      await expect(page.locator(`link[hreflang="${lang}"]`)).toHaveAttribute('href', href);
    }
    const data = await page.locator('script[type="application/ld+json"]').evaluateAll(
      nodes => nodes.map(node => JSON.parse(node.textContent))
    );
    expect(data.find(item => item['@type'] === 'Organization').url).toBe(url);
    expect(data.find(item => item['@type'] === 'FAQPage').mainEntity.length).toBe(await page.locator('#faq button').count());
    const broken = await page.locator('a[href^="#"]').evaluateAll(anchors =>
      anchors.filter(a => !document.getElementById(a.hash.slice(1))).map(a => a.hash));
    expect(broken).toEqual([]);
    console.log(locale, await page.title());
  }
  await page.goto('/' + query + '#faq', {waitUntil: 'networkidle'});
  expect(new URL(page.url()).hash).toBe('#faq');
  expect(sessions.at(-1)).toMatchObject({landingPage: '/uk', gclid: 'test+1', gbraid: 'b', wbraid: 'w', utmCampaign: 'a&b'});
  for (const locale of ['ru', 'en', 'uk']) {
    await page.locator(`.language-switcher a[href="/${locale}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', languages[locale]);
  }
} finally {
  await browser.close();
}
