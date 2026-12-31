import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = ['', 'map', 'how', 'pricing', 'faq', 'contact', 'privacy', 'terms', 'walk', 'assist', 'work', 'campaigns', 'redeem', 'admin'];
for (const lang of ['th', 'en']) for (const p of PAGES) test(`${lang}/${p || 'home'}: titled, translated, fits the screen, accessible`, async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/tiles\.openfreemap|Failed to load resource/.test(m.text()) && problems.push(m.text()));
  await page.goto(`${lang}/${p ? p + '/' : ''}`);
  await expect(page.locator('h1').first()).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  expect(await page.title()).toMatch(lang === 'th' ? /[\u0E00-\u0E7F]/ : /Derndee/);
  await expect(page.locator('link[hreflang]')).toHaveCount(3);
  expect(await page.locator('body').innerText()).not.toMatch(/undefined|\[object|\{\w+[|}]|NaN/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('.maplibregl-map').analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`)).toEqual([]);
  expect(problems).toEqual([]);
});

test('switching language stays on the same page and is remembered', async ({ page }) => {
  await page.goto('en/faq/?x=1');
  await page.locator('[data-lang]').click();
  await expect(page).toHaveURL(/\/th\/faq\/\?x=1$/);
  await page.goto('./');
  await expect(page).toHaveURL(/\/th\/$/);
});
test.describe('first visit', () => {
  test.use({ locale: 'th-TH' });
  test('follows a Thai browser', async ({ page }) => { await page.goto('./'); await expect(page).toHaveURL(/\/th\/$/); });
});
test('short QR links reach the coupon page', async ({ page }) => { await page.goto('r/ABC2345'); await expect(page).toHaveURL(/\/th\/r\/\?c=ABC2345$/); });
