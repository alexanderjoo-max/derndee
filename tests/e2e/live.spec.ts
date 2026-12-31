import { expect, test } from '@playwright/test';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
/** The build that real customers would see: no sample people, no admin, nothing pretending to be saved on a server. */
const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; });

test('contains no sample data, admin or job screens', () => {
  for (const l of ['th', 'en']) for (const p of ['admin', 'work']) expect(existsSync(`dist-live/${l}/${p}`)).toBe(false);
  const text = files('dist-live').filter((f) => /\.(m?js|html|json)$/.test(f)).map((f) => [f, readFileSync(f, 'utf8')] as const);
  for (const word of ['Sample walker $', 'Sample noodle', 'sample@example.com', 'sim_']) expect(text.filter(([, t]) => t.includes(word)).map(([f]) => f)).toEqual([]);
  expect(text.filter(([f, t]) => f.endsWith('.html') && t.includes('demo-bar')).map(([f]) => f)).toEqual([]);
});
test('an empty map still leads somewhere, and the request goes to the team', async ({ page }) => {
  await page.goto('en/map/?area=TH100703'); await expect(page.locator('.demo-bar')).toHaveCount(0);
  await page.getByRole('button', { name: /Request this area|Ask for/i }).first().click();
  await page.getByLabel(/phone|email|LINE/i).last().fill('shop@example.com'); await page.locator('dialog').getByRole('button').filter({ hasNotText: /close/i }).last().click();
  await expect(page.locator('a[href^="mailto:team@example.com"]')).toBeVisible();
});
