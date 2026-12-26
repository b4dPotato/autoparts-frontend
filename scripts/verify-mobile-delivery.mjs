import {chromium, expect} from '@playwright/test';

const origin = new URL(process.env.BASE_URL ?? 'http://localhost:3000').origin;
const browser = await chromium.launch({channel: 'chrome'});

try {
  const page = await browser.newPage({
    viewport: {width: 412, height: 823}, deviceScaleFactor: 1.75, isMobile: true
  });
  const events = [];
  await page.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname.startsWith('/api/')) {
      if (url.pathname === '/api/tracking/event') events.push(request.postDataJSON().type);
      return route.fulfill({json: {ok: true, created: false}});
    }
    return request.method() === 'GET' ? route.continue() : route.abort();
  });
  await page.goto(origin + '/uk', {waitUntil: 'networkidle'});
  expect(events).toEqual(['page_view']);

  const logos = page.locator('#brands img');
  await logos.first().scrollIntoViewIfNeeded();
  await logos.first().evaluate(image => image.decode());
  const width = await logos.first().evaluate(image => Number(new URL(image.currentSrc).searchParams.get('w')));
  expect(width).toBeGreaterThanOrEqual(56 * 1.75);
  expect(width).toBeLessThanOrEqual(160);
  expect(await logos.evaluateAll(images => images.some(i => !i.offsetWidth && i.currentSrc))).toBe(false);

  // Browsers can fire the two lifecycle events in either order.
  const attempts = await page.evaluate(() => {
    let count = 0;
    let accepted = true;
    navigator.sendBeacon = () => { count++; return accepted; };
    function visibility(value) {
      Object.defineProperty(document, 'visibilityState', {configurable: true, value});
      document.dispatchEvent(new Event('visibilitychange'));
    }
    visibility('hidden');
    window.dispatchEvent(new Event('pagehide'));
    const first = count;
    visibility('visible');
    window.dispatchEvent(new Event('pagehide'));
    visibility('hidden');
    const second = count;
    visibility('visible');
    accepted = false;
    visibility('hidden');
    accepted = true;
    window.dispatchEvent(new Event('pagehide'));
    return [first, second, count];
  });
  expect(attempts).toEqual([1, 2, 4]);
} finally {
  await browser.close();
}
