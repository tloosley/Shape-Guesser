/**
 * Main-shape rules and hand-written exceptions.
 *
 * By default a country keeps its largest polygon plus any polygon that is near
 * it, or large relative to it. Everything here is editable: change a value, run
 * `npm run data`, then look at docs/contact-sheet.html.
 */

/** Always treat polygons within this distance of the largest one as "near". */
export const NEAR_KM = 60;
/** ...or within this fraction of the largest polygon's own diameter. */
export const NEAR_DIAMETER_FRACTION = 0.3;
/** A polygon with at least this share of the largest polygon's area is "large". */
export const LARGE_AREA_SHARE = 0.2;
/** Large polygons still have to lie within this many diameters. */
export const LARGE_MAX_DIAMETERS = 1.5;

/** [west, south, east, north] in degrees. West may exceed east to cross 180°. */
export type Box = [number, number, number, number];

export interface ShapeOverride {
  /** Keep only polygons whose centre is in one of these boxes. Replaces the rules. */
  only?: Box[];
  /** Keep every polygon. */
  all?: boolean;
  /** Drop polygons whose centre is in one of these boxes, after the rules. */
  drop?: Box[];
  /** Enlarge islands smaller than this many units (of 1000) to a dot of that diameter. */
  dots?: number;
  /** Extra area to frame in the reveal map. */
  revealBoxes?: Box[];
  /** Why; "reviewed" means the default rules were checked and are right. */
  why: string;
}

export const SHAPE_OVERRIDES: Record<string, ShapeOverride> = {
  FRA: { only: [[-6, 41, 10, 52]], why: 'Mainland France with Corsica; no overseas departments' },
  NLD: { only: [[3, 50, 8, 54]], why: 'European Netherlands; no Caribbean municipalities' },
  NOR: { only: [[4, 57, 32, 72]], why: 'Mainland and coastal islands; no Svalbard, Jan Mayen or Bouvet' },
  ESP: { only: [[-10, 35.95, 5, 44]], why: 'Mainland and the Balearics; no Canaries, Ceuta or Melilla' },
  PRT: { only: [[-10, 36, -6, 43]], why: 'Mainland; no Azores or Madeira' },
  DNK: { all: true, why: 'Reviewed: Greenland and the Faroes are separate in the source; Bornholm is kept' },
  USA: {
    only: [[-125, 24, -66, 50]],
    revealBoxes: [[-172, 52, -130, 71], [-161, 18, -154, 23]],
    why: 'Contiguous states; Alaska and Hawaii appear in the reveal',
  },
  CHL: { only: [[-77, -56.5, -66, -17]], why: 'Mainland and Tierra del Fuego; no Pacific islands' },
  ECU: { only: [[-82, -6, -75, 2]], why: 'Mainland; the Galápagos would halve its size' },
  RUS: { all: true, why: 'Whole country, including Kaliningrad and the Arctic islands' },
  IDN: { all: true, why: 'The whole archipelago is recognisable' },
  FJI: { only: [[176.5, -19.6, -178, -15.7]], dots: 16, why: 'Viti Levu, Vanua Levu and Lau; no distant Rotuma' },
  KIR: { only: [[172, -3, 177.5, 4]], dots: 34, why: 'The Gilbert Islands, home to the capital and most people' },
  MDV: { all: true, dots: 16, why: 'The double chain of atolls is the recognisable part' },
  FSM: { all: true, dots: 36, why: 'Yap, Chuuk, Pohnpei and Kosrae, spread west to east' },
  MHL: { only: [[165, 4, 173, 12.5]], dots: 34, why: 'Both island chains; no remote Bokak' },
  SYC: { only: [[55, -5, 56.2, -3.5]], dots: 22, why: 'The inner islands around Mahé; Aldabra is 1,100 km away' },
  MUS: { only: [[57, -21, 58, -19.8]], why: 'The main island; Rodrigues and Agaléga are far away' },
  NZL: { only: [[166, -48, 179, -34]], why: 'North, South and Stewart islands; no Chathams or subantarctic islands' },
  ZAF: { only: [[16, -35, 33, -22]], why: 'Mainland; no Prince Edward Islands' },
  GNQ: { only: [[8, 0.8, 12, 4]], why: 'Río Muni and Bioko; no distant Annobón' },
  AUS: { only: [[112, -44, 154, -10]], why: 'Mainland and Tasmania; no Macquarie Island' },
  TUV: { all: true, dots: 38, why: 'All nine atolls' },
  PLW: { only: [[134, 6.8, 135, 8.3]], dots: 22, why: 'Main group; no South-west Islands' },
  TON: { only: [[-176, -22, -173.5, -18]], dots: 32, why: 'Tongatapu, Haʻapai and Vavaʻu; no remote Niuas' },
  ATG: { all: true, why: 'Both main islands' },
  KNA: { all: true, why: 'Both islands' },
  VCT: { all: true, dots: 24, why: 'Saint Vincent with the Grenadines chain' },
  STP: { all: true, why: 'Both islands' },
  COM: { all: true, why: 'All three islands' },
  CPV: { all: true, dots: 20, why: 'The horseshoe of islands is the recognisable part' },
  BHS: { all: true, dots: 14, why: 'Whole archipelago' },
  VUT: { all: true, dots: 20, why: 'The Y-shaped chain' },
  SLB: { only: [[155, -12.2, 163, -6]], dots: 16, why: 'The main double chain; no Santa Cruz Islands' },
  JPN: { only: [[128, 30, 146.5, 46]], why: 'The four main islands; the Ryukyus would shrink them' },
  MYS: { all: true, why: 'Peninsular Malaysia and Malaysian Borneo' },
  PHL: { all: true, why: 'Whole archipelago' },
  GRC: { all: true, why: 'Mainland, Crete and the Aegean islands' },
  WSM: { all: true, why: 'Both islands' },
  TTO: { all: true, why: 'Both islands' },
  CRI: { drop: [[-88, 5, -86.5, 6]], why: 'No Cocos Island' },
  COL: { drop: [[-82.5, 3, -79, 14]], why: 'No San Andrés, Providencia or Malpelo' },
  IND: { only: [[68, 6, 98, 36]], drop: [[92, 6, 94.5, 14.5], [71, 8, 74.2, 13]], why: 'Mainland; no Andaman, Nicobar or Lakshadweep islands' },
  BRA: { drop: [[-34, -21, -28, 1]], why: 'No Atlantic islands' },
  VEN: { drop: [[-64, 15, -63, 16]], why: 'No Aves Island' },
  HND: { drop: [[-84.2, 17, -83.5, 18]], why: 'No Swan Islands' },
  YEM: { drop: [[52, 11.5, 55, 13]], why: 'Mainland; no Socotra' },
  AGO: { all: true, why: 'Includes Cabinda' },
  PNG: { all: true, why: 'Mainland, New Britain, New Ireland and Bougainville' },
  AZE: { all: true, why: 'Includes Nakhchivan' },
  OMN: { all: true, why: 'Includes Musandam' },
  TLS: { all: true, why: 'Includes Oecusse' },
};

/**
 * Separate Natural Earth features folded into the country around them.
 * Baikonur is Kazakh territory leased to Russia; left out, it is a pinhole in the shape.
 */
export const ABSORB: Record<string, string> = { Baikonur: 'KAZ' };
