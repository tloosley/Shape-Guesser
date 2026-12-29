import { isCountryId } from './countries.ts';
import type { DailyEntry, DailyLog } from './daily.ts';
import type { Units } from './geo.ts';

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

export const SAVE_VERSION = 1;

export interface Save {
  version: typeof SAVE_VERSION;
  settings: Settings;
  daily: DailyLog;
}

export const emptySave = (): Save => ({ version: SAVE_VERSION, settings: { ...DEFAULT_SETTINGS }, daily: {} });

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

/** Checks a saved or imported file completely before any of it is used. */
export function parseSave(text: string): ParseResult {
  try {
    const raw = object(JSON.parse(text), 'the file');
    if (raw.version !== SAVE_VERSION) throw new Invalid('version is not supported');
    return { ok: true, save: { version: SAVE_VERSION, settings: parseSettings(raw.settings), daily: parseDaily(raw.daily) } };
  } catch (error) {
    if (error instanceof Invalid) return { ok: false, reason: error.message };
    return { ok: false, reason: 'the file is not valid JSON' };
  }
}
