import {afterEach, describe, expect, it, vi} from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('Google conversions', () => {
  it('sends only allowlisted fields and one legacy, channel and GA signal per receipt', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA4_MEASUREMENT_ID', 'G-TEST123456');
    for (const name of ['PHONE','TELEGRAM','VIBER','WHATSAPP','FORM']) {
      vi.stubEnv('NEXT_PUBLIC_ADS_' + name + '_LABEL', name);
    }
    const {reportConversion, contactType} = await import('../src/lib/tracking/conversions');
    const gtag = vi.fn();
    vi.stubGlobal('window', {gtag});
    for (const href of ['tel:123456789','https://t.me/+123456789','viber://chat?number=123456789','https://wa.me/123456789','form']) {
      const type = href === 'form' ? 'form_submit' : contactType(href);
      const token = crypto.randomUUID();
      reportConversion(type, token);
      reportConversion(type, token);
      expect(gtag).toHaveBeenCalledWith('event', type === 'form_submit' ? 'generate_lead' : type,
        {send_to: 'G-TEST123456'});
      expect(gtag).toHaveBeenCalledWith('event', 'conversion', {
        send_to: 'AW-18266849083/' + type.split('_')[0].toUpperCase(), transaction_id: token
      });
    }
    reportConversion('contact_open', crypto.randomUUID());
    reportConversion(contactType('https://other.invalid/t.me/123456789'), crypto.randomUUID());
    reportConversion('phone_click', '123456789');
    expect(gtag).toHaveBeenCalledTimes(15);
    expect(JSON.stringify(gtag.mock.calls)).not.toContain('123456789');
  });

  it('preserves legacy conversion alone by default and tolerates blocked tags', async () => {
    for (const name of ['NEXT_PUBLIC_GA4_MEASUREMENT_ID', 'NEXT_PUBLIC_ADS_FORM_LABEL']) {
      vi.stubEnv(name, '');
    }
    const {reportConversion} = await import('../src/lib/tracking/conversions');
    const gtag = vi.fn();
    vi.stubGlobal('window', {gtag});
    reportConversion('form_submit', crypto.randomUUID());
    expect(gtag).toHaveBeenCalledOnce();
    gtag.mockImplementation(() => {throw Error('blocked');});
    expect(() => reportConversion('phone_click', crypto.randomUUID())).not.toThrow();
  });
});
