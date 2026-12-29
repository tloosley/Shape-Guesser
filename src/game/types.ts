export const TIERS = ['Easy', 'Medium', 'Hard', 'Expert'] as const;
export type Tier = (typeof TIERS)[number];

export const CONTINENTS = [
  'Africa',
  'Asia',
  'Europe',
  'North America',
  'South America',
  'Oceania',
] as const;
export type Continent = (typeof CONTINENTS)[number];

/** [longitude, latitude] in degrees. */
export type LonLat = [number, number];

export interface Country {
  /** ISO 3166-1 alpha-3; the unique ID used everywhere. */
  id: string;
  iso2: string;
  isoNumeric: string;
  name: string;
  answers: string[];
  continent: Continent;
  subregion: string;
  capitals: string[];
  capitalNote?: string;
  /** UN members sharing a land border. */
  neighbours: string[];
  /** Square kilometres. */
  area: number;
  landlocked: boolean;
  /** Centre of the main shape, used for distances. */
  centre: LonLat;
  tier: Tier;
}

export interface Shape {
  /** SVG path in a SHAPE_SIZE square, north up. */
  path: string;
  /** Centre of the azimuthal equal-area projection. */
  centre: LonLat;
  /** Projection scale, and translation. */
  k: number;
  t: [number, number];
  /** Number of separate pieces of land drawn. */
  parts: number;
  /** Drawn width and height in the square. */
  size: [number, number];
  /** Extra [w, s, e, n] boxes the reveal should frame. */
  reveal?: [number, number, number, number][];
}

/** Side of the square every shape is drawn in. */
export const SHAPE_SIZE = 1000;
