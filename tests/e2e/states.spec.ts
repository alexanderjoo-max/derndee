import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { offered } from './helpers';

const check = async (page: Page, name: string) => {
  await page.waitForTimeout(300);
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('.maplibregl-map').analyze();
  expect.soft(axe.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`), name).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} fits`).toBeLessThanOrEqual(0);
  const small = await page.evaluate(() => [...document.querySelectorAll('main .btn, main .chip, .work button')].filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 44; }).map((e) => e.textContent));
  expect.soft(small, `${name} tap targets`).toEqual([]);
};
/** Screens that only exist while a campaign is under way. */
for (const lang of ['th', 'en']) test(`${lang}: screens during a campaign are accessible and fit`, async ({ page }) => {
  const broke: string[] = []; page.on('pageerror', (e) => broke.push(e.message));
  const mine = (await offered(page)).replace('/en/', `/${lang}/`);
  await page.goto(`${lang}/work/`); await check(page, 'job offer'); await page.locator('.offer .btn.leaf').click(); await expect(page.locator('.job')).toBeVisible();
  await page.locator('.job .huge').click(); await expect(page.locator('.job.on')).toBeVisible(); await check(page, 'on a shift');
  const code = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('derndee-state-v1')!); return s.assignments.find((a: any) => a.id === s.shifts.find((y: any) => y.status === 'started').assignmentId).code; });
  await page.locator('.job .huge').click(); for (const i of [1, 2]) { await page.locator('.work-tabs button').nth(i).click(); await check(page, `walker tab ${i}`); }
  await page.goto(`${lang}/r/?c=${code}`); await expect(page.locator('[data-code]')).toBeVisible(); await check(page, 'coupon');
  await page.goto(mine); await expect(page.locator('.results')).toBeVisible(); await check(page, 'results');
  await page.goto(`${lang}/admin/`); await check(page, 'admin to do');
  for (let i = 1; i < 7; i++) { await page.locator('.tabs button').nth(i).click(); await check(page, `admin tab ${i}`); if (i === 1) { await page.locator('.camp', { hasText: 'Test Noodles' }).click(); await check(page, 'admin campaign'); } }
  expect(broke).toEqual([]);
});
