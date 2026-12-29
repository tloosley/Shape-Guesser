import { isCountryId } from './countries.ts';
import { calendarDay, puzzleDate, dailyCountry, type DailyEntry, type DailyLog } from './daily.ts';
import type { Units } from './geo.ts';
import { MASTERY_DAYS, type CountryRecord } from './mastery.ts';
import { addRound, confusionKey, MODES, type Progress } from './progress.ts';
import { newRound } from './round.ts';
import { TWIST_IDS } from './twists.ts';

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  palette: 'standard' | 'colourblind';
  units: Units;
  motion: 'system' | 'reduce';
  sound: boolean;
  vibration: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  palette: 'standard',
  units: 'km',
  motion: 'system',
  sound: false,
  vibration: true,
};

export const SAVE_VERSION = 2;

export interface Save extends Progress {
  /** Twists the player has got a country right with. */
  twists: string[];
  /** When each achievement was earned, as a calendar day. */
  achievements: Record<string, number>;
  version: typeof SAVE_VERSION;
  settings: Settings;
  daily: DailyLog;
}

export const emptySave = (): Save => ({
  version: SAVE_VERSION,
  settings: { ...DEFAULT_SETTINGS },
  daily: {},
  countries: {},
  modes: {},
  confusions: {},
  twists: [],
  achievements: {},
});

export type ParseResult = { ok: true; save: Save } | { ok: false; reason: string };

/** Thrown while checking; never escapes parseSave. */
class Invalid extends Error {}

type Json = Record<string, unknown>;

function object(value: unknown, where: string): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Invalid(`${where} is not an object`);
  return value as Json;
}
function integer(value: unknown, where: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new Invalid(`${where} is not a whole number from ${min} to ${max}`);
  }
  return value;
}
function oneOf<T>(value: unknown, where: string, allowed: readonly T[]): T {
  if (!allowed.includes(value as T)) throw new Invalid(`${where} is not a known value`);
  return value as T;
}
function countryList(value: unknown, where: string, max: number): string[] {
  if (!Array.isArray(value) || value.length > max || !value.every(isCountryId) || new Set(value).size !== value.length) {
    throw new Invalid(`${where} is not a list of countries`);
  }
  return value;
}

const MAX_PUZZLE = 100_000;

function parseSettings(value: unknown): Settings {
  const s = object(value, 'settings');
  return {
    theme: oneOf(s.theme, 'theme', ['system', 'light', 'dark']),
    palette: oneOf(s.palette, 'palette', ['standard', 'colourblind']),
    units: oneOf(s.units, 'units', ['km', 'mi']),
    motion: oneOf(s.motion, 'motion', ['system', 'reduce']),
    sound: oneOf(s.sound, 'sound', [true, false]),
    vibration: oneOf(s.vibration, 'vibration', [true, false]),
  };
}

function parseDaily(value: unknown): DailyLog {
  const log: DailyLog = {};
  for (const [key, raw] of Object.entries(object(value, 'daily'))) {
    const puzzle = integer(Number(key), 'puzzle number', 1, MAX_PUZZLE);
    const e = object(raw, `puzzle ${puzzle}`);
    const entry: DailyEntry = {
      guesses: countryList(e.guesses, 'guesses', 6),
      hints: integer(e.hints, 'hints', 0, 5),
      status: oneOf(e.status, 'status', ['playing', 'won', 'lost']),
      startedOn: integer(e.startedOn, 'start day', 1, MAX_PUZZLE),
    };
    if (e.finishedOn !== undefined) entry.finishedOn = integer(e.finishedOn, 'finish day', 1, MAX_PUZZLE);
    log[puzzle] = entry;
  }
  return log;
}

const MAX_COUNT = 10_000_000;

function parseCountries(value: unknown): Save['countries'] {
  const result: Save['countries'] = {};
  for (const [id, raw] of Object.entries(object(value, 'countries'))) {
    if (!isCountryId(id)) throw new Invalid('countries has an unknown country');
    const r = object(raw, id);
    if (!Array.isArray(r.days) || r.days.length > MASTERY_DAYS) throw new Invalid(`${id} has a bad list of days`);
    const record: CountryRecord = {
      right: integer(r.right, 'right answers', 0, MAX_COUNT),
      wrong: integer(r.wrong, 'wrong answers', 0, MAX_COUNT),
      level: oneOf(r.level, 'level', [0, 1, 2, 3, 4]),
      days: r.days.map((day) => integer(day, 'day', 0, MAX_COUNT)),
      box: oneOf(r.box, 'box', [1, 2, 3, 4]),
      due: integer(r.due, 'review day', 0, MAX_COUNT),
      missed: oneOf(r.missed, 'missed', [true, false]),
    };
    result[id] = record;
  }
  return result;
}

function parseModes(value: unknown): Save['modes'] {
  const result: Save['modes'] = {};
  for (const [key, raw] of Object.entries(object(value, 'modes'))) {
    const mode = oneOf(key, 'mode', MODES as readonly string[]) as (typeof MODES)[number];
    const m = object(raw, mode);
    result[mode] = { played: integer(m.played, 'games played', 0, MAX_COUNT), best: integer(m.best, 'best score', 0, MAX_COUNT) };
  }
  return result;
}

function parseConfusions(value: unknown): Save['confusions'] {
  const result: Save['confusions'] = {};
  for (const [key, count] of Object.entries(object(value, 'confusions'))) {
    const [a = '', b = '', extra] = key.split('-');
    if (extra !== undefined || !isCountryId(a) || !isCountryId(b) || a === b || confusionKey(a, b) !== key) {
      throw new Invalid('confusions has an unknown pair');
    }
    result[key] = integer(count, 'mix-ups', 1, MAX_COUNT);
  }
  return result;
}

function parseTwists(value: unknown): string[] {
  if (!Array.isArray(value) || new Set(value).size !== value.length) throw new Invalid('twists is not a list');
  return value.map((id) => oneOf(id, 'twist', TWIST_IDS));
}

function parseAchievements(value: unknown): Save['achievements'] {
  const result: Save['achievements'] = {};
  for (const [id, day] of Object.entries(object(value, 'achievements'))) {
    if (!/^[a-z0-9-]{1,40}$/.test(id)) throw new Invalid('achievements has an unknown entry');
    result[id] = integer(day, 'day', 0, MAX_COUNT);
  }
  return result;
}

/**
 * Upgrades, one version at a time. Each takes the unchecked file of the version before
 * and returns the next; the result is then checked in full like any other.
 */
const MIGRATIONS: Record<number, (old: Json) => Json> = {
  // Version 2 added country records. Rebuild them from the Daily puzzles already played.
  1: (old) => {
    const daily = parseDaily(old.daily);
    let progress: Progress = { countries: {}, modes: {}, confusions: {} };
    for (const puzzle of Object.keys(daily).map(Number).sort((a, b) => a - b)) {
      const { guesses, hints, status, finishedOn } = daily[puzzle]!;
      const day = calendarDay(new Date(puzzleDate(finishedOn ?? puzzle).toISOString().slice(0, 10) + 'T12:00:00'));
      progress = addRound(progress, { ...newRound(dailyCountry(puzzle)), guesses, hints, status }, day);
    }
    return { ...old, ...progress, twists: [], achievements: {}, version: 2 };
  },
};

/** Checks a saved or imported file completely, upgrading it if it is old, before any of it is used. */
export function parseSave(text: string): ParseResult {
  try {
    let raw = object(JSON.parse(text), 'the file');
    const version = integer(raw.version, 'version', 1, SAVE_VERSION);
    for (let v = version; v < SAVE_VERSION; v++) raw = MIGRATIONS[v]!(raw);
    return {
      ok: true,
      save: {
        version: SAVE_VERSION,
        settings: parseSettings(raw.settings),
        daily: parseDaily(raw.daily),
        countries: parseCountries(raw.countries),
        modes: parseModes(raw.modes),
        confusions: parseConfusions(raw.confusions),
        twists: parseTwists(raw.twists),
        achievements: parseAchievements(raw.achievements),
      },
    };
  } catch (error) {
    if (error instanceof Invalid) return { ok: false, reason: error.message };
    return { ok: false, reason: 'the file is not valid JSON' };
  }
}
