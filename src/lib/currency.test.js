import { detectCountryCurrency } from './currency';

describe('country-based currency', () => {
  it('uses the learner locale, not a manual preference', () => {
    expect(detectCountryCurrency('en-NG')).toBe('NGN');
    expect(detectCountryCurrency('en-GH')).toBe('GHS');
    expect(detectCountryCurrency('en-GB')).toBe('GBP');
    expect(detectCountryCurrency('en-US')).toBe('USD');
  });

  it('maps Eurozone locales to EUR', () => {
    expect(detectCountryCurrency('de-DE')).toBe('EUR');
    expect(detectCountryCurrency('fr-FR')).toBe('EUR');
  });

  it('falls back to USD for unknown regions', () => {
    expect(detectCountryCurrency('xx-XX')).toBe('USD');
    expect(detectCountryCurrency('')).toBe('USD');
  });
});
