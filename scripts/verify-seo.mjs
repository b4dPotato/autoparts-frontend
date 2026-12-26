import {chromium, expect} from '@playwright/test';

const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
const site = 'https://autoparts.in.ua';
const languages = {uk: site + '/uk', ru: site + '/ru', en: site + '/en', 'x-default': site + '/uk'};
const groups = [
  {uk: 'pidbir-za-vin', ru: 'podbor-po-vin', en: 'parts-by-vin'},
  {uk: 'b-u-avtozapchastyny', ru: 'bu-avtozapchasti', en: 'used-auto-parts'}
];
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
  for (const path of ['/404.html', '/uk/missing', '/ru/parts-by-vin', '/uk/used-auto-parts', '/p966212134-toyota-8954360050.html']) {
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
  expect(entries).toHaveLength(9);
  const titles = new Set();
  const descriptions = new Set();
  const headings = new Set();
  async function checkContent() {
    await expect(page.locator('h1')).toHaveCount(1);
    titles.add(await page.title());
    descriptions.add(await page.locator('meta[name=description]').getAttribute('content'));
    headings.add(await page.locator('h1').innerText());
    const links = await page.locator('a[href^="/"]').evaluateAll(nodes => nodes.map(node => node.pathname));
    for (const path of links) expect(entries.some(item => item.url === site + path), path).toBe(true);
  }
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
    await checkContent();
    for (const group of groups) await expect(page.locator(`main a[href="/${locale}/${group[locale]}"]`)).toHaveCount(1);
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
  for (const group of groups) {
    const urls = Object.fromEntries(Object.entries(group).map(([lang, slug]) => [lang, languages[lang] + '/' + slug]));
    urls['x-default'] = urls.uk;
    for (const locale of ['uk', 'ru', 'en']) {
      const url = urls[locale];
      const path = new URL(url).pathname;
      expect(entries).toContainEqual({url, languages: urls, date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)});
      const response = await page.goto(path + query, {waitUntil: 'networkidle'});
      expect(response.status()).toBe(200);
      expect(response.request().redirectedFrom()).toBeNull();
      expect(response.headers()['x-robots-tag'] ?? '').not.toContain('noindex');
      await expect(page.locator('meta[name=robots][content*=noindex]')).toHaveCount(0);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', url);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url);
      await expect(page.locator('link[hreflang]')).toHaveCount(4);
      for (const [lang, href] of Object.entries(urls)) {
        await expect(page.locator(`link[hreflang="${lang}"]`)).toHaveAttribute('href', href);
        if (lang !== 'x-default') {
          await expect(page.locator(`.language-switcher a[hreflang="${lang}"]`)).toHaveAttribute('href', new URL(href).pathname);
        }
      }
      const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
      expect(graph.find(item => item['@type'] === 'Service')).toMatchObject({url, name: await page.locator('h1').textContent()});
      expect(graph.find(item => item['@type'] === 'BreadcrumbList').itemListElement.map(item => item.item)).toEqual([languages[locale], url]);
      expect(sessions.at(-1)).toMatchObject({landingPage: path, gclid: 'test+1'});
      const location = await page.evaluate(() => Array.from(window.dataLayer).find(entry => entry[0] === 'set')[1].page_location);
      expect(location).toBe(new URL(path, baseURL).href);
      await checkContent();
      console.log(path, await page.title());
    }
  }
  for (const values of [titles, descriptions, headings]) {
    expect(values.size).toBe(9);
    for (const value of values) expect(value?.trim()).toBeTruthy();
  }
} finally {
  await browser.close();
}
