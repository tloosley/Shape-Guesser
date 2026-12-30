import { expect, test } from '@playwright/test';
import { COUNTRIES } from '../src/game/countries.ts';
import { answer, guess, onScreen, puzzle, TODAY, wrong } from './helpers.ts';

test('Quick Review asks ten countries, then shows what changed', async ({ page }) => {
  await page.goto('./#/practice');
  await page.getByRole('button', { name: 'Start' }).click();
  for (let i = 0; i < 10; i++) {
    const name = await onScreen(page);
    if (i === 3) {
      await page.getByRole('button', { name: 'Give up' }).click();
      await page.getByRole('button', { name: 'Show the answer' }).click();
    } else await page.getByRole('button', { name, exact: true }).click();
    await page.getByRole('button', { name: i < 9 ? 'Next country' : 'See what changed' }).click();
  }
  await expect(page.getByTestId('review')).toContainText('9 of 10 named');
  await expect(page.getByRole('heading', { name: '9 moved up' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '1 to look at again' })).toBeVisible();
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page.getByText('1 ready to review')).toBeVisible();
});

test('Put It on the Map: tap, place, score', async ({ page }) => {
  await page.goto('./#/place');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('button', { name: 'Tap the map to drop a pin' })).toBeDisabled();
  for (let i = 0; i < 10; i++) {
    const path = await page.getByRole('img', { name: 'Outline of a country' }).locator('path').getAttribute('d');
    expect(path).toBeTruthy();
    const map = page.getByRole('application');
    const box = (await map.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByTestId('pin')).toBeAttached();
    // Nothing on the page may name the country before the pin is placed.
    await expect(page.getByTestId('answer')).toHaveCount(0);
    await page.getByRole('button', { name: 'Place it here' }).click();
    const name = (await page.getByTestId('answer').textContent())!;
    expect(COUNTRIES.some((c) => c.name === name)).toBe(true);
    await expect(page.getByTestId('distance')).toContainText('points');
    await page.getByRole('button', { name: /Next country|See your score/ }).click();
  }
  await expect(page.getByTestId('total')).toContainText('points');
  await expect(page.getByText('A new best!')).toBeVisible();
  await page.goto('./#/stats');
  await expect(page.getByText('Put It on the Map')).toBeVisible();
});

test('Put It on the Map can be played with the keyboard', async ({ page }) => {
  await page.goto('./#/place');
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('application').focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Shift+ArrowUp');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('announcer')).toContainText('30° north, 12° east, on land');
  await page.keyboard.press('+');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('answer')).toBeFocused();
});

for (const [width, height] of [[320, 256], [375, 400], [667, 375]] as const) {
  test(`hints, description and giving up are reachable at ${width}×${height}`, async ({ page }) => {
    await page.clock.setFixedTime(TODAY);
    await page.setViewportSize({ width, height });
    await page.goto(`./#/daily/${puzzle}`);
    await guess(page, wrong[0]!);
    const more = () => page.getByRole('button', { name: /^More/ }).click();
    await more();
    await expect(page.getByRole('button', { name: 'Back to home' })).toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: /^Hint/ }).click();
    await expect(page.getByTestId('hints')).toBeInViewport();
    await more();
    await page.getByRole('button', { name: 'Describe this shape' }).click();
    await expect(page.locator('main p[tabindex="0"]')).toBeInViewport();
    // The very shortest screens scroll once everything is open.
    await page.getByRole('combobox').scrollIntoViewIfNeeded();
    await expect(page.getByRole('combobox')).toBeInViewport({ ratio: 1 });
    await more();
    await page.getByRole('button', { name: 'Back to answering' }).click();
    await expect(page.getByRole('combobox')).toBeInViewport({ ratio: 1 });
    await more();
    await page.getByRole('button', { name: 'Give up' }).click();
    await expect(page.getByRole('button', { name: 'Show the answer' })).toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'Show the answer' }).click();
    await expect(page.getByTestId('answer')).toHaveText(answer.name);
  });
}
