import { expect, test } from '@playwright/test';

test('find a station, filter, and ask for walkers where there are few', async ({ page }) => {
  await page.goto('en/map/');
  const search = page.getByRole('combobox', { name: /Search district/ });
  await search.fill('Asok'); await page.getByRole('option', { name: /Asok/ }).first().click();
  await expect(page.locator('.picked li')).toHaveCount(1);
  await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByRole('button', { name: 'Monday' }).click(); await page.getByRole('button', { name: 'Evening' }).click(); await page.getByRole('button', { name: 'Basic English' }).click();
  await expect(page.getByText('3 on')).toBeVisible();
  await page.getByRole('button', { name: 'Request this area' }).last().click();
  const box = page.getByRole('dialog');
  await box.getByRole('button', { name: 'Send request' }).click();
  await expect(box.getByRole('alert')).toHaveText(/phone number, email or LINE/);
  await box.getByLabel(/Phone, email/).fill('shop@example.com'); await box.getByLabel(/Budget/).fill('5,000'); await box.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByRole('dialog', { name: 'Request saved' })).toBeVisible();
  await page.goto('en/admin/'); await page.getByRole('button', { name: 'Demand', exact: true }).click();
  await expect(page.getByText('shop@example.com')).toBeVisible();
});

test('near my shop picks areas within a distance', async ({ page }) => {
  await page.goto('en/map/');
  await page.getByRole('button', { name: 'Near my shop' }).click(); await page.getByRole('button', { name: 'Use my location' }).click();
  await page.getByRole('button', { name: /^Add \d+ area/ }).click();
  expect(await page.locator('.picked li').count()).toBeGreaterThan(2);
});

test('the list works without a map', async ({ page }) => {
  await page.route('https://tiles.openfreemap.org/**', (r) => r.abort());
  await page.goto('en/map/');
  await expect(page.getByText('The map did not load.')).toBeVisible();
  await page.locator('summary', { hasText: 'Pathum Wan' }).click(); await page.getByRole('checkbox', { name: /Lumphini/ }).check();
  await expect(page.locator('.picked li')).toHaveCount(1);
});

test.describe('slow connection', () => {
  test.use({ serviceWorkers: 'block' }); // so the delay below is not bypassed
  test('on a slow connection, search says it is loading instead of finding nothing', async ({ page }) => {
    let go = () => {}; const held = new Promise<void>((r) => (go = r));
    await page.route('**/places.json', async (r) => { await held; await r.continue(); });
    await page.goto('en/map/'); await page.getByRole('combobox', { name: /Search district/ }).fill('Asok');
    await expect(page.getByRole('option')).toHaveText('Loading…'); go();
    await expect(page.getByRole('option', { name: /Asok/ }).first()).toBeVisible();
  });
});
