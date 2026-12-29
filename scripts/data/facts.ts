/** Corrections to world-countries 5.1.0, each with its reason. */

/** British-English display names where we differ from the source's common name. */
export const DISPLAY_NAMES: Record<string, string> = {
  TUR: 'Turkey',
};

export const CAPITALS: Record<string, { capitals: string[]; note?: string }> = {
  NRU: { capitals: ['Yaren'], note: 'seat of government; Nauru has no official capital' },
  GNQ: { capitals: ['Ciudad de la Paz'], note: 'replaced Malabo by decree in January 2026' },
  BOL: { capitals: ['Sucre', 'La Paz'], note: 'Sucre is constitutional, La Paz the seat of government' },
  SWZ: { capitals: ['Mbabane', 'Lobamba'], note: 'Mbabane is administrative, Lobamba royal and legislative' },
  LKA: { capitals: ['Sri Jayawardenepura Kotte', 'Colombo'], note: 'Kotte is legislative, Colombo commercial' },
  ZAF: { capitals: ['Pretoria', 'Cape Town', 'Bloemfontein'], note: 'executive, legislative and judicial in turn' },
  MNG: { capitals: ['Ulaanbaatar'] },
  LUX: { capitals: ['Luxembourg City'] },
  USA: { capitals: ['Washington, D.C.'] },
  ISL: { capitals: ['Reykjavík'] },
  ATG: { capitals: ["St John's"] },
  GRD: { capitals: ["St George's"] },
};

/** Land borders to drop. Sri Lanka and India are separated by sea. */
export const REMOVED_BORDERS: [string, string][] = [['LKA', 'IND']];
