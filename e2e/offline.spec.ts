import { expect, test } from '@playwright/test';
import { answer, guess, puzzle, TODAY } from './helpers.ts';

test('everything works offline after the first load', async ({ page, context, baseURL }) => {
  const elsewhere: string[] = [];
  context.on('request', (request) => {
    if (/^http/.test(request.url()) && !request.url().startsWith(baseURL!)) elsewhere.push(request.url());
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));

  await page.goto('./');
  await page.evaluate(async () => {
    const { active } = await navigator.serviceWorker.ready;
    if (active!.state !== 'activated') await new Promise((done) => active!.addEventListener('statechange', done));
  });
  await context.setOffline(true);
  await page.clock.setFixedTime(TODAY);
  await page.reload();

  await page.getByRole('link', { name: 'Play today’s Daily' }).click();
  await expect(page.getByRole('heading', { name: `Daily No. ${puzzle}` })).toBeVisible();
  await guess(page, answer.name);
  await expect(page.getByTestId('answer')).toHaveText(answer.name);
  await expect(page.getByRole('img', { name: /^Map/ })).toBeVisible(); // The world map, loaded separately.

  for (const [path, button] of [
    ['classic', 'Start'],
    ['time-attack', 'Start the clock'],
    ['survival', 'Start'],
    ['place', 'Start'],
    ['practice', 'Start'],
    ['duel', /Start|Play/],
    ['pass-and-play', 'Start'],
  ] as const) {
    await page.goto(`./#/${path}`);
    await page.reload(); // A cold start each time, with no connection.
    await page.getByRole('button', { name: button }).first().click();
    if (path === 'pass-and-play') await page.getByRole('button', { name: 'I’m ready' }).click();
    await expect(page.locator('main svg').first()).toBeVisible();
  }
  for (const [path, title] of [['atlas', 'Your atlas'], ['stats', 'Stats'], ['settings', 'Settings'], ['about', 'About'], ['archive', 'Daily archive']]) {
    await page.goto(`./#/${path}`);
    await page.reload();
    await expect(page.getByRole('heading', { name: title!, exact: true })).toBeVisible();
  }
  await page.goto('./#/atlas');
  await page.getByRole('radio', { name: 'Globe' }).check();
  await expect(page.locator('canvas')).toBeVisible();
  expect(errors).toEqual([]);
  expect(elsewhere).toEqual([]);
});

test('can be installed', async ({ page, request }) => {
  await page.goto('./');
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const address = new URL(href!, page.url());
  const manifest = (await (await request.get(address.href)).json()) as { scope: string; start_url: string; icons: { src: string; sizes: string }[] };
  const { pathname } = new URL(page.url());
  expect([manifest.scope, manifest.start_url]).toEqual([pathname, pathname]);
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, address).href);
    expect(response.headers()['content-type']).toBe('image/png');
    const png = await response.body();
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(icon.sizes);
  }
  expect((await request.get(await page.locator('link[rel=apple-touch-icon]').getAttribute('href') ?? '')).ok()).toBe(true);
});
