import { expect, test } from '@playwright/test';
import { book, tab } from './helpers';

test('book, approve, pay by slip, confirm', async ({ page }) => {
  await book(page);
  await page.getByRole('link', { name: 'See my campaign' }).click(); const mine = page.url();
  await expect(page.locator('.timeline .now')).toContainText('Being checked'); await expect(page.getByText('Pay for this campaign')).toHaveCount(0);
  await page.goto('en/admin/'); const card = page.locator('li.card', { hasText: 'Test Noodles' });
  await expect(card).toContainText('135 THB'); // margin: 900 charged for handing out, 765 to walkers
  await card.getByRole('button', { name: 'Reject' }).click(); await card.getByRole('button', { name: 'Reject' }).click(); await expect(page.getByRole('alert').first()).toContainText('Write a reason'); await card.getByRole('button', { name: 'Cancel' }).click();
  await card.getByRole('button', { name: 'Approve' }).click();
  await page.goto(mine); await expect(page.getByText('do not send real money')).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({ name: 'slip.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') });
  await expect(page.getByText('Slip received.')).toBeVisible();
  await page.goto('en/admin/'); await page.getByRole('button', { name: 'Confirm payment' }).click();
  await page.goto(mine); await expect(page.locator('.timeline .now')).toContainText('Finding walkers');
});

test('blocked ads are refused and the plan survives a language switch', async ({ page }) => {
  await page.goto('en/map/?area=TH100703'); await page.getByRole('button', { name: 'Next' }).click(); await page.getByRole('button', { name: /^Flyer/ }).click();
  await page.locator('[data-lang]').click(); await expect(page).toHaveURL(/\/th\/map/);
  await expect(page.getByRole('button', { name: /^ใบปลิว/ })).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => { const k = 'derndee-draft-v1', d = JSON.parse(localStorage.getItem(k)!); localStorage.setItem(k, JSON.stringify({ ...d, step: 4, headline: 'x', needsDesign: true, businessName: 'x', contact: 'a@b.co', category: 'gambling', walkers: 3 })); });
  await page.reload(); await page.getByRole('button', { name: 'ส่งให้ตรวจ' }).click();
  await expect(page.getByRole('alert')).toHaveText('เราไม่รับโฆษณาประเภทนี้');
});

test('price edits apply to new bookings only', async ({ page }) => {
  await book(page); await page.goto('en/admin/'); await tab(page, 'Settings');
  await page.locator('summary', { hasText: 'Coupon card' }).click(); await page.getByLabel('Business price, baht').first().fill('9.00'); await page.getByRole('button', { name: 'Save' }).first().click(); await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await tab(page, 'Campaigns'); await expect(page.locator('.camp', { hasText: 'Test Noodles' })).toContainText('1,380 THB');
});
