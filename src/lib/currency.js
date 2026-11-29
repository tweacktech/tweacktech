/** Pick a display currency from the visitor's own region. */

const EUROPE = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR',
  'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK',
  'SI', 'ES', 'SE',
]);

export const REGION_CURRENCY = {
  NG: 'NGN',
  GH: 'GHS',
  GB: 'GBP',
  US: 'USD',
  CA: 'USD',
  AU: 'USD',
  IN: 'USD',
  ZA: 'USD',
};

export const detectCountryCurrency = (locale) => {
  try {
    const value =
      locale ||
      new Intl.DateTimeFormat().resolvedOptions().locale ||
      (typeof navigator !== 'undefined' && navigator.language) ||
      '';
    const parts = String(value).split(/[-_]/);
    const region = (parts[1] || parts[2] || '').toUpperCase();
    if (EUROPE.has(region)) return 'EUR';
    return REGION_CURRENCY[region] || 'USD';
  } catch {
    return 'USD';
  }
};
