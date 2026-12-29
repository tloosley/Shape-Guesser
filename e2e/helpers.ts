import type { Page } from '@playwright/test';
import { dailyCountry, puzzleNumber } from '../src/game/daily.ts';
import { COUNTRIES, country } from '../src/game/countries.ts';
import { shapeOf } from '../src/game/shapes.ts';

/** 10 January 2027, at noon. */
export const TODAY = new Date('2027-01-10T12:00:00Z');
export const puzzle = puzzleNumber(TODAY);
export const answer = country(dailyCountry(puzzle));
export const wrong = COUNTRIES.filter((c) => c.id !== answer.id && c.tier === 'Easy').map((c) => c.name);

export async function guess(page: Page, name: string): Promise<void> {
  await page.getByRole('combobox', { name: 'Name the country' }).fill(name);
  await page.keyboard.press('Enter');
}

/** Works out which country is on screen from its outline, as a player would. */
export async function onScreen(page: Page): Promise<string> {
  const path = await page.getByRole('img', { name: 'Outline of a country' }).locator('path').first().getAttribute('d');
  const found = COUNTRIES.find((c) => shapeOf(c.id).path === path);
  if (!found) throw new Error('No country has this outline');
  return found.name;
}
