// src/lib/im-cart/country-codes.ts
//
// Short, hand-curated list of ISO country codes + international dial
// prefixes used by the checkout contact-number field. Not exhaustive —
// covers the primary IndoniseaMade buyer markets. If a buyer's country
// is not listed they can still submit (the "Other" entry defers to the
// free-form input alone).

export interface CountryDialCode {
  readonly iso: string;
  readonly name: string;
  readonly prefix: string;
}

export const COUNTRY_DIAL_CODES: ReadonlyArray<CountryDialCode> = [
  { iso: 'GB', name: 'United Kingdom', prefix: '+44' },
  { iso: 'IE', name: 'Ireland', prefix: '+353' },
  { iso: 'US', name: 'United States', prefix: '+1' },
  { iso: 'CA', name: 'Canada', prefix: '+1' },
  { iso: 'AU', name: 'Australia', prefix: '+61' },
  { iso: 'NZ', name: 'New Zealand', prefix: '+64' },
  { iso: 'ID', name: 'Indonesia', prefix: '+62' },
  { iso: 'SG', name: 'Singapore', prefix: '+65' },
  { iso: 'MY', name: 'Malaysia', prefix: '+60' },
  { iso: 'HK', name: 'Hong Kong', prefix: '+852' },
  { iso: 'JP', name: 'Japan', prefix: '+81' },
  { iso: 'KR', name: 'South Korea', prefix: '+82' },
  { iso: 'TH', name: 'Thailand', prefix: '+66' },
  { iso: 'PH', name: 'Philippines', prefix: '+63' },
  { iso: 'VN', name: 'Vietnam', prefix: '+84' },
  { iso: 'IN', name: 'India', prefix: '+91' },
  { iso: 'AE', name: 'United Arab Emirates', prefix: '+971' },
  { iso: 'SA', name: 'Saudi Arabia', prefix: '+966' },
  { iso: 'DE', name: 'Germany', prefix: '+49' },
  { iso: 'FR', name: 'France', prefix: '+33' },
  { iso: 'NL', name: 'Netherlands', prefix: '+31' },
  { iso: 'IT', name: 'Italy', prefix: '+39' },
  { iso: 'ES', name: 'Spain', prefix: '+34' },
  { iso: 'BE', name: 'Belgium', prefix: '+32' },
  { iso: 'CH', name: 'Switzerland', prefix: '+41' },
  { iso: 'AT', name: 'Austria', prefix: '+43' },
  { iso: 'SE', name: 'Sweden', prefix: '+46' },
  { iso: 'NO', name: 'Norway', prefix: '+47' },
  { iso: 'DK', name: 'Denmark', prefix: '+45' },
  { iso: 'FI', name: 'Finland', prefix: '+358' },
  { iso: 'PT', name: 'Portugal', prefix: '+351' },
  { iso: 'PL', name: 'Poland', prefix: '+48' },
  { iso: 'CZ', name: 'Czechia', prefix: '+420' },
  { iso: 'ZA', name: 'South Africa', prefix: '+27' },
  { iso: 'BR', name: 'Brazil', prefix: '+55' },
  { iso: 'MX', name: 'Mexico', prefix: '+52' },
];
