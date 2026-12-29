import { createRng, shuffle } from './rng.ts';
import { shapeOf } from './shapes.ts';
import type { Country } from './types.ts';

/** What the player has done so far, which is all a twist may react to. */
export interface TwistInput {
  /** Fixes anything random for one round. */
  seed: string;
  wrong: number;
  elapsedMs: number;
}

/** What to draw. Every field is optional; an empty view is the plain outline. */
export interface TwistView {
  /** Degrees clockwise. */
  rotation?: number;
  /** Squares of a PEEK_GRID × PEEK_GRID cover that have been lifted. */
  uncovered?: number[];
  /** 0–1: how much of the outline has been drawn. */
  drawn?: number;
  /** Quarters of the shape, each moved from its place by dx, dy and turned. */
  pieces?: { quarter: number; dx: number; dy: number; turn: number }[];
  /** Show the countries around the answer, and not the answer. */
  surroundings?: boolean;
  /** Show the four choices as shapes, and the answer's name. */
  pickShape?: boolean;
}

/**
 * One twist. To add another: write an object of this type and put it in TWISTS.
 * If it needs a new kind of drawing, add a field to TwistView and draw it in ui/Stage.tsx.
 */
export interface Twist {
  id: string;
  name: string;
  /** One line for the setup screen. */
  about: string;
  /** Classic scores are multiplied by this. */
  bonus: (elapsedMs: number) => number;
  bonusLabel: string;
  /** Leaves out countries it does not work for. */
  suits: (country: Country) => boolean;
  view: (input: TwistInput) => TwistView;
  /** Set when the view changes with time; the clock stops here. */
  durationMs?: number;
}

export const PEEK_GRID = 4;
const PEEK_START = 3;
const PEEK_STEP = 3;
export const SKETCH_MS = 20_000;
export const JIGSAW_MS = 18_000;

const progress = (elapsed: number, duration: number) => Math.min(1, Math.max(0, elapsed / duration));
/** Scattered dots look much the same when cut up, turned or half drawn. */
const isSolid = (c: Country) => shapeOf(c.id).parts <= 45 && c.tier !== 'Expert';
const isLopsided = (c: Country) => {
  const [w, h] = shapeOf(c.id).size;
  return Math.max(w, h) / Math.min(w, h) >= 1.08;
};

const spin: Twist = {
  id: 'spin',
  name: 'Spin',
  about: 'The shape is turned, so north is not up',
  bonus: () => 1.1,
  bonusLabel: '+10%',
  // A nearly round shape gives nothing away by its angle.
  suits: (c) => isSolid(c) && isLopsided(c),
  view: ({ seed }) => ({ rotation: 40 + Math.floor(createRng(`spin:${seed}`)() * 281) }),
};

const peek: Twist = {
  id: 'peek',
  name: 'Peek',
  about: 'The shape is covered, and each wrong guess uncovers more',
  bonus: () => 1.2,
  bonusLabel: '+20%',
  suits: isSolid,
  view: ({ seed, wrong }) => {
    const rng = createRng(`peek:${seed}`);
    // Start with one of the middle squares, which always has some of the shape in it.
    const middle = shuffle([5, 6, 9, 10], rng);
    const rest = shuffle(Array.from({ length: PEEK_GRID ** 2 }, (_, i) => i).filter((i) => i !== middle[0]), rng);
    return { uncovered: [middle[0]!, ...rest].slice(0, PEEK_START + wrong * PEEK_STEP) };
  },
};

const sketch: Twist = {
  id: 'sketch',
  name: 'Sketch',
  about: 'The outline draws itself slowly, and early answers score more',
  bonus: (elapsed) => 1.3 - 0.3 * progress(elapsed, SKETCH_MS),
  bonusLabel: 'up to +30%',
  suits: (c) => isSolid(c) && shapeOf(c.id).parts <= 20,
  view: ({ elapsedMs }) => ({ drawn: progress(elapsedMs, SKETCH_MS) }),
  durationMs: SKETCH_MS,
};

const jigsaw: Twist = {
  id: 'jigsaw',
  name: 'Jigsaw',
  about: 'Cut into four pieces that slowly come together',
  bonus: () => 1.15,
  bonusLabel: '+15%',
  suits: isSolid,
  view: ({ seed, elapsedMs }) => {
    const rng = createRng(`jigsaw:${seed}`);
    // Every quarter starts in another quarter's place.
    const shift = 1 + Math.floor(rng() * 3);
    const apart = 1 - progress(elapsedMs, JIGSAW_MS);
    const pieces = [0, 1, 2, 3].map((quarter) => {
      const place = (quarter + shift) % 4;
      const turn = (rng() < 0.5 ? -1 : 1) * (50 + rng() * 80);
      return {
        quarter,
        dx: ((place % 2) - (quarter % 2)) * 500 * apart,
        dy: (Math.floor(place / 2) - Math.floor(quarter / 2)) * 500 * apart,
        turn: turn * apart,
      };
    });
    return { pieces };
  },
  durationMs: JIGSAW_MS,
};

const neighbours: Twist = {
  id: 'neighbours',
  name: 'Neighbours',
  about: 'You see only the countries around it, with a gap where it belongs',
  bonus: () => 1.2,
  bonusLabel: '+20%',
  // Islands, and countries with one neighbour, leave too little to go on.
  suits: (c) => c.neighbours.length >= 2,
  view: () => ({ surroundings: true }),
};

const impostor: Twist = {
  id: 'impostor',
  name: 'Impostor',
  about: 'You get the name; pick its shape from four',
  bonus: () => 1.05,
  bonusLabel: '+5%',
  suits: () => true,
  view: () => ({ pickShape: true }),
};

export const TWISTS: readonly Twist[] = [spin, peek, sketch, jigsaw, neighbours, impostor];
export const TWIST_IDS = TWISTS.map((t) => t.id);
export const twistById = (id: string | undefined): Twist | undefined => TWISTS.find((t) => t.id === id);
