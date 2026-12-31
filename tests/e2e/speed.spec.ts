import { expect, test } from '@playwright/test';

test('filters stay under 300 ms with 5,000 walkers', async ({ page }) => {
  await page.goto('en/map/?walkers=5000');
  await expect(page.locator('.map-box')).toHaveAttribute('data-ready', 'true', { timeout: 30_000 });
  await page.getByRole('button', { name: /^Filters/ }).click();
  const times: number[] = [];
  for (const name of ['Monday', 'Lunch', 'Market', 'Basic English', 'Flyer', 'Evening']) {
    times.push(await page.getByRole('button', { name, exact: true }).evaluate((el) => new Promise<number>((ok) => { const t = performance.now(); (el as HTMLElement).click(); requestAnimationFrame(() => requestAnimationFrame(() => ok(performance.now() - t))); })));
  }
  console.log('filter to paint, ms:', times.map(Math.round).join(' '));
  expect(Math.max(...times)).toBeLessThan(300);
});
