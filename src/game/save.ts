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
}

export const emptySave = (): Save => ({ version: SAVE_VERSION, settings: { ...DEFAULT_SETTINGS } });
