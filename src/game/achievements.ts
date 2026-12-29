import { COUNTRIES, country } from './countries.ts';
import { dailyStreak } from './daily.ts';
import { MASTERED } from './mastery.ts';
import type { Save } from './save.ts';
import type { Series } from './series.ts';
import { TWIST_IDS } from './twists.ts';
import { CONTINENTS, type Continent, type Tier } from './types.ts';

/** Things that happen once and leave no trace in the totals. */
export type GameEvent =
  | { kind: 'classic'; series: Series; tier: Tier }
  | { kind: 'duel'; score: number; toBeat: number };

interface Context {
  save: Save;
  /** Today's puzzle number. */
  today: number;
  event?: GameEvent;
}

export interface Achievement {
  id: string;
  name: string;
  about: string;
  /** How far along the player is. Earned when the first number reaches the second. */
  progress: (context: Context) => [number, number];
}

/** Square kilometres. Twenty members are smaller. */
const MICROSTATE_AREA = 750;
const microstates = COUNTRIES.filter((c) => c.area < MICROSTATE_AREA).map((c) => c.id);

const named = (save: Save, ids: readonly string[]) => ids.filter((id) => (save.countries[id]?.right ?? 0) > 0).length;
const once = (done: boolean | undefined): [number, number] => [done ? 1 : 0, 1];
const dailyWins = (save: Save) => Object.values(save.daily).filter((e) => e.status === 'won');
/** Shown while unfinished; never above the target. */
const towards = (have: number, need: number): [number, number] => [Math.min(have, need), need];

const CONTINENT_NAMES: Record<Continent, string> = {
  Africa: 'Cape to Cairo',
  Asia: 'Silk Road',
  Europe: 'Grand Tour',
  'North America': 'Northern Lights',
  'South America': 'Down the Andes',
  Oceania: 'Island Hopper',
};

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'landfall', name: 'Landfall', about: 'Name your first country', progress: ({ save }) => towards(named(save, Object.keys(save.countries)), 1) },
  { id: 'daily-first', name: 'Set Sail', about: 'Solve a Daily', progress: ({ save }) => towards(dailyWins(save).length, 1) },
  { id: 'daily-ace', name: 'At a Glance', about: 'Solve a Daily with your first guess and no hints', progress: ({ save }) => once(dailyWins(save).some((e) => e.guesses.length === 1 && e.hints === 0)) },
  { id: 'daily-last', name: 'Any Port in a Storm', about: 'Solve a Daily with your last guess', progress: ({ save }) => once(dailyWins(save).some((e) => e.guesses.length === 6)) },
  { id: 'streak-7', name: 'Seven Seas', about: 'Reach a seven-day Daily streak', progress: ({ save, today }) => towards(dailyStreak(save.daily, today).best, 7) },
  { id: 'streak-30', name: 'Old Salt', about: 'Reach a 30-day Daily streak', progress: ({ save, today }) => towards(dailyStreak(save.daily, today).best, 30) },
  ...CONTINENTS.map((continent): Achievement => {
    const ids = COUNTRIES.filter((c) => c.continent === continent).map((c) => c.id);
    return {
      id: `continent-${continent.toLowerCase().replace(' ', '-')}`,
      name: CONTINENT_NAMES[continent],
      about: `Name every country in ${continent}`,
      progress: ({ save }) => [named(save, ids), ids.length],
    };
  }),
  { id: 'world', name: 'Circumnavigator', about: 'Name all 193 countries', progress: ({ save }) => [named(save, COUNTRIES.map((c) => c.id)), COUNTRIES.length] },
  { id: 'microstates', name: 'Magnifying Glass', about: 'Name five of the smallest countries, under 750 km²', progress: ({ save }) => towards(named(save, microstates), 5) },
  { id: 'landlocked', name: 'Dry Land', about: 'Name 20 landlocked countries', progress: ({ save }) => towards(named(save, COUNTRIES.filter((c) => c.landlocked).map((c) => c.id)), 20) },
  { id: 'mastered-10', name: 'By Heart', about: 'Master ten countries', progress: ({ save }) => towards(Object.values(save.countries).filter((r) => r.level === MASTERED).length, 10) },
  { id: 'time-25', name: 'Quick March', about: 'Get 25 right in one Time Attack', progress: ({ save }) => towards(save.modes.timeAttack?.best ?? 0, 25) },
  { id: 'survival-20', name: 'Hardy Explorer', about: 'Survive 20 countries', progress: ({ save }) => towards(save.modes.survival?.best ?? 0, 20) },
  { id: 'classic-perfect', name: 'True North', about: 'Finish a Classic game with ten right first time and no hints', progress: ({ event }) => once(event?.kind === 'classic' && event.series.rounds.length === 10 && event.series.rounds.every((r) => r.status === 'won' && r.guesses.length === 1 && r.hints === 0)) },
  { id: 'classic-expert', name: 'Uncharted', about: 'Name at least five in an Expert Classic game', progress: ({ event }) => once(event?.kind === 'classic' && event.tier === 'Expert' && event.series.rounds.filter((r) => r.status === 'won' && country(r.answer).tier === 'Expert').length >= 5) },
  { id: 'twists', name: 'All Angles', about: 'Get one right with each of the six twists', progress: ({ save }) => [save.twists.length, TWIST_IDS.length] },
  { id: 'duel', name: 'Pistols at Dawn', about: 'Beat a friend’s score in a Duel', progress: ({ event }) => once(event?.kind === 'duel' && event.score > event.toBeat) },
];

/** Achievements reached now and not yet recorded. */
export const newAchievements = (context: Context): Achievement[] =>
  ACHIEVEMENTS.filter((a) => {
    if (context.save.achievements[a.id] !== undefined) return false;
    const [have, need] = a.progress(context);
    return have >= need;
  });
