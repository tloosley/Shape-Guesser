import { expect, test } from '@playwright/test';
import { duelSeries, encodeDuel } from '../src/game/duel.ts';
import { country } from '../src/game/countries.ts';
import { guess, onScreen } from './helpers.ts';

test('open a Duel link, play the same ten countries and win', async ({ page }) => {
  const duel = { seed: 'e2e', tier: 'Medium', continent: 'Europe', score: 900 } as const;
  await page.goto(`./#/duel/${encodeDuel(duel)}`);
  await expect(page.getByTestId('to-beat')).toContainText('900');
  await expect(page.getByText('Score set by your friend')).toBeVisible();
  await page.getByRole('button', { name: 'Accept' }).click();
  for (const { answer } of duelSeries(duel).rounds) {
    await guess(page, country(answer).name);
    await expect(page.getByTestId('answer')).toHaveText(country(answer).name);
    await page.getByRole('button', { name: /Next country|See your score/ }).click();
  }
  await expect(page.getByTestId('verdict')).toContainText('You win');
  await expect(page.getByTestId('total')).toHaveText('1,000 points');
});

test('a broken Duel link is refused politely', async ({ page }) => {
  for (const bad of ['1-e2e-10-9999-aaaa', '<img src=x onerror=alert(1)>', 'nonsense']) {
    await page.goto(`./#/duel/${encodeURIComponent(bad)}`);
    await expect(page.getByRole('heading', { name: 'This link does not work' })).toBeVisible();
    await expect(page.locator('img')).toHaveCount(0);
  }
});

test('Time Attack counts right answers and stops', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/time-attack');
  await page.getByRole('button', { name: 'Start the clock' }).click();
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: await onScreen(page), exact: true }).click();
    await page.clock.runFor(400);
  }
  await expect(page.getByText('3 right')).toBeVisible();
  await page.clock.runFor(70_000);
  await expect(page.getByTestId('total')).toHaveText('3 countries');
  await expect(page.getByText('A new best!')).toBeVisible();
});

test('Survival ends after three lost lives', async ({ page }) => {
  await page.goto('./#/survival');
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('button', { name: await onScreen(page), exact: true }).click();
  await page.getByRole('button', { name: 'Next country' }).click();
  for (const left of ['2 lives left', '1 life left', '0 lives left']) {
    await page.getByRole('button', { name: /Skip/ }).click();
    await page.getByRole('button', { name: 'Show the answer' }).click();
    await expect(page.getByRole('img', { name: left })).toBeVisible();
    await page.getByRole('button', { name: /Next country|See your score/ }).click();
  }
  await expect(page.getByTestId('total')).toHaveText('1 survived');
});

test('Practice brings a missed country back', async ({ page }) => {
  await page.goto('./#/practice');
  await page.getByRole('button', { name: 'Start' }).click();
  const missed = await onScreen(page);
  await page.getByRole('button', { name: 'Give up' }).click();
  await page.getByRole('button', { name: 'Show the answer' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByRole('heading', { name: '1 to look at again' })).toBeVisible();
  await page.getByRole('button', { name: 'Change settings' }).click();
  await expect(page.getByTestId('waiting')).toHaveText('1 country is waiting for review.');
  await page.getByRole('button', { name: 'Start' }).click();
  expect(await onScreen(page)).toBe(missed);
});

test('Pass and Play takes turns and names a winner', async ({ page }) => {
  await page.goto('./#/pass-and-play');
  await page.getByLabel('Name of player 1').fill('Ada');
  await page.getByRole('button', { name: 'Start' }).click();
  for (let i = 0; i < 6; i++) {
    await expect(page.getByTestId('pass-to')).toHaveText(`Pass the phone to ${i % 2 ? 'Player 2' : 'Ada'}`);
    await page.getByRole('button', { name: 'I’m ready' }).click();
    if (i % 2 === 0) await page.getByRole('button', { name: await onScreen(page), exact: true }).click();
    else {
      await page.getByRole('button', { name: 'Give up' }).click();
      await page.getByRole('button', { name: 'Show the answer' }).click();
    }
    await page.getByRole('button', { name: /Next country|See your score/ }).click();
  }
  await expect(page.getByTestId('winner')).toHaveText('Ada wins');
});

test('leaving a game asks first', async ({ page }) => {
  await page.goto('./#/classic');
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('button', { name: 'Back to home' }).click();
  await page.getByRole('button', { name: 'Stay' }).click();
  await expect(page.getByRole('heading', { name: 'Round 1 of 10' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to home' }).click();
  await page.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(page.getByRole('link', { name: /Play today/ })).toBeVisible();
});
