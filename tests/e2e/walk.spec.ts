import { expect, test, type Page } from '@playwright/test';
const print = (page: Page) => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('#walk canvas')!; return c.toDataURL('image/jpeg', 0.3); });
test('the walk moves, can be paused, and jumps between neighbourhoods', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('en/'); await page.locator('#walk canvas').scrollIntoViewIfNeeded();
  const a = await print(page); await expect.poll(() => print(page)).not.toBe(a);
  await page.getByRole('button', { name: 'Pause' }).click(); await page.waitForTimeout(100);
  const still = await print(page); await page.waitForTimeout(400); expect(await print(page)).toBe(still);
  for (const name of ['Riverside', 'School gate', 'Silom', 'Night market', 'Yaowarat']) { const before = await print(page); await page.getByRole('button', { name }).click(); await expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true'); expect(await print(page)).not.toBe(before); }
  await page.getByRole('button', { name: 'Play' }).click(); const b = await print(page); await expect.poll(() => print(page)).not.toBe(b);
  await expect(page.getByText('An illustration, not live results.')).toBeVisible(); expect(errors).toEqual([]);
});
test('people who prefer no movement get a finished picture', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage(); await page.goto('en/'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
  const a = await print(page); await page.waitForTimeout(500); expect(await print(page)).toBe(a); await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
});
test('the price beside the map ends on the real price', async ({ page }) => {
  await page.goto('en/'); await page.locator('.city').scrollIntoViewIfNeeded(); await expect(page.locator('#tally')).toContainText('1,200 THB', { timeout: 9000 }); await expect(page.locator('#tally')).toContainText('4 areas, 4 walkers, 1 day'); await expect(page.locator('.city .on')).toHaveCount(4);
});
