/**
 * Continents. The default comes from world-countries' region, with Central
 * America and the Caribbean placed in North America. The countries below span,
 * or are often argued to span, two continents; this list fixes our choice.
 */
export const CONTINENT_OVERRIDES: Record<string, { continent: string; why: string }> = {
  RUS: { continent: 'Europe', why: 'Capital and most of its people are west of the Urals' },
  TUR: { continent: 'Asia', why: 'About 97% of its land is in Anatolia' },
  KAZ: { continent: 'Asia', why: 'Only the strip west of the Ural river is in Europe' },
  AZE: { continent: 'Asia', why: 'Follows the UN grouping (Western Asia)' },
  GEO: { continent: 'Asia', why: 'Follows the UN grouping (Western Asia)' },
  ARM: { continent: 'Asia', why: 'Follows the UN grouping (Western Asia)' },
  CYP: { continent: 'Europe', why: 'On the Asian plate, but an EU member' },
  EGY: { continent: 'Africa', why: 'Only Sinai is in Asia' },
  IDN: { continent: 'Asia', why: 'Western New Guinea is in Oceania; the rest is in Asia' },
  TLS: { continent: 'Asia', why: 'Follows the UN grouping (South-eastern Asia)' },
};
