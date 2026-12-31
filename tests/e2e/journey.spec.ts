import { expect, test, type Page } from '@playwright/test';
import { book, tab } from './helpers';

/** Booked, approved, paid and offered to walkers, all through the screens. Returns the business's campaign link. */
async function offered(page: Page) {
  await book(page); await page.getByRole('link', { name: 'See my campaign' }).click(); const mine = page.url();
  await page.goto('en/admin/'); await page.getByLabel(/Bonus per coupon/).fill('5'); await page.getByRole('button', { name: 'Approve' }).first().click();
  await page.goto(mine); await page.getByRole('button', { name: 'Use a sample slip' }).click();
  await page.goto('en/admin/'); await page.getByRole('button', { name: 'Confirm payment' }).click(); await page.getByRole('button', { name: 'Match walkers' }).click();
  await page.getByRole('button', { name: /Offer to the best 3/ }).click();
  await expect(page.locator('.cover')).toContainText('0 accepted, 3 held, 3 needed');
  return mine;
}
const openCampaign = async (page: Page) => { await page.goto('en/admin/'); await page.locator('.tabs').getByRole('button', { name: 'Campaigns' }).click(); await page.locator('.camp', { hasText: 'Test Noodles' }).click(); };

test('one whole campaign: offer, accept, walk, scan, redeem, prove', async ({ page, browser }) => {
  test.setTimeout(120_000);
  const mine = await offered(page);
  // The walker sees exact pay before saying yes, then accepts.
  await page.goto('en/work/'); await expect(page.locator('.offer-pay')).toContainText('150 THB'); await expect(page.locator('.offer-pay')).toContainText('5 THB');
  await page.getByRole('button', { name: 'Accept' }).click(); await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  // The other two are accepted from the admin page; then the campaign is scheduled.
  await openCampaign(page);
  for (const left of [1, 0]) { await page.getByRole('button', { name: 'Demo: accept for them' }).first().click(); await expect(page.getByRole('button', { name: 'Demo: accept for them' })).toHaveCount(left); }
  await expect(page.locator('.tag', { hasText: 'Scheduled' })).toBeVisible();
  // Stock cannot go below nothing.
  await page.getByLabel('Quantity').fill('600'); await page.getByRole('button', { name: 'Record' }).click();
  await page.locator('#sk').selectOption('delivered'); await page.getByLabel('Quantity').fill('601'); await page.getByRole('button', { name: 'Record' }).click(); await expect(page.getByRole('alert').first()).toContainText('not that many');
  // Start and finish, with one location reading each.
  await page.goto('en/work/'); await page.getByRole('button', { name: 'Start', exact: true }).click(); await expect(page.locator('.job.on')).toBeVisible();
  await page.getByRole('button', { name: 'My QR' }).click(); await expect(page.locator('.my-qr .qr')).toBeVisible();
  const code = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('derndee-state-v1')!); const x = s.shifts.find((y: any) => y.status === 'started'); return s.assignments.find((a: any) => a.id === x.assignmentId).code; });
  await page.getByLabel('How many are left?').fill('999'); await page.getByRole('button', { name: 'Finish', exact: true }).click(); await expect(page.getByRole('alert').first()).toContainText('how many are left');
  await page.getByLabel('How many are left?').fill('12'); await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await page.getByRole('button', { name: 'Money' }).click(); await expect(page.locator('.earn')).toContainText('150 THB');
  // A customer scans, gets one coupon however often they scan, and it works once.
  await page.goto(`r/${code}`); await expect(page).toHaveURL(/\/r\/\?c=/); const coupon = await page.locator('[data-code]').getAttribute('data-code');
  await page.reload(); await expect(page.locator('[data-code]')).toHaveAttribute('data-code', coupon!);
  await page.goto('en/redeem/'); await page.getByLabel('Coupon code').fill(coupon!.toLowerCase()); await page.getByRole('button', { name: 'Check code' }).click(); await page.getByRole('button', { name: 'Mark as used' }).click(); await expect(page.getByRole('heading', { name: 'Done. Coupon used.' })).toBeVisible();
  await page.getByRole('button', { name: 'Check another' }).click(); await page.getByLabel('Coupon code').fill(coupon!); await page.getByRole('button', { name: 'Check code' }).click(); await expect(page.getByRole('alert')).toContainText('already been used');
  // Admin sees that location was noted and accepts the proof.
  await page.goto('en/admin/'); await expect(page.getByText('Location noted')).toHaveCount(2); await page.getByRole('button', { name: 'Accept proof' }).click(); await expect(page.getByRole('button', { name: 'Accept proof' })).toHaveCount(0);
  await page.goto(mine); await expect(page.locator('.timeline .now')).toContainText('Out walking');
  // Results: 200 given, 12 left. One person scanned twice.
  const tile = (k: string) => page.locator('.tiles div', { hasText: k }).locator('dd');
  await expect(tile('Handed out')).toHaveText('188'); await expect(tile('People who scanned')).toHaveText('1'); await expect(tile('Coupons used')).toHaveText('1'); await expect(tile('Cost per coupon used')).toHaveText('1,380 THB');
  await page.getByText('See as a table').click(); await expect(page.locator('.chart td').last()).not.toBeEmpty();
  expect(await page.locator('main').innerText()).not.toMatch(/Sample walker/); // a business never sees who walked
  // The walker is owed 150 for the shift and 5 for the coupon. Pay it, and the walker sees it.
  await page.goto('en/admin/'); await tab(page, 'Payouts'); const row = page.locator('tr', { hasText: '155.00' }); await expect(row).toHaveCount(1);
  const file = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download CSV' }).click(); expect((await file).suggestedFilename()).toMatch(/derndee-payouts-.*\.csv/);
  await row.getByRole('button', { name: 'Mark as paid' }).click(); await page.goto('en/work/'); await page.getByRole('button', { name: 'Money' }).click(); await expect(page.locator('.picked')).toContainText('Paid');
  // Run again opens the same plan at the price step, with a fresh date.
  await page.goto(mine); await page.getByRole('button', { name: 'Run again' }).click(); await expect(page.locator('[data-total]')).toHaveAttribute('data-total', String(600 * 230));
  // Codes mean nothing in someone else's browser.
  const other = await (await browser.newContext({ locale: 'en-GB' })).newPage(); await other.goto(new URL(`en/r/?c=${code}`, page.url().split('/en/')[0] + '/').href); await expect(other.getByRole('heading')).toContainText('not active'); await other.context().close();
});

test('saying no costs a walker nothing, and dropping out reopens matching', async ({ page }) => {
  await offered(page); await page.goto('en/work/'); const who = await page.locator('#who').inputValue();
  await page.getByRole('button', { name: 'No thanks' }).click();
  const w = await page.evaluate((id) => (JSON.parse(localStorage.getItem('derndee-state-v1')!).walkers as any[]).find((x) => x.id === id), who);
  expect(w).toBeUndefined(); // unchanged sample walkers are never saved
  await openCampaign(page); await expect(page.locator('.cover')).toContainText('2 held'); await expect(page.getByRole('button', { name: /Offer to the best 1/ })).toBeVisible();
  await page.getByRole('button', { name: 'Demo: accept for them' }).first().click(); await page.getByRole('button', { name: 'Remove and replace' }).first().click(); await page.getByRole('button', { name: 'Yes', exact: true }).click();
  await expect(page.getByRole('button', { name: /Offer to the best 2/ })).toBeVisible();
});

test('admin sees scan totals and warning signs without pay changing', async ({ page }) => {
  await page.goto('en/admin/'); await tab(page, 'Campaigns'); await page.locator('.camp', { hasText: 'Sample noodle shop' }).click();
  const box = page.locator('section', { has: page.getByRole('heading', { name: 'Scans', exact: true }) }).last(); await expect(box).toContainText('Nothing unusual');
  await page.evaluate(() => { const k = 'derndee-state-v1', s = JSON.parse(localStorage.getItem(k)!), x = s.scans[0]; for (let i = 0; i < 25; i++) s.scans.push({ ...x, id: 'x' + i, deviceId: 'same', point: { lat: 18.79, lng: 98.98 } }); localStorage.setItem(k, JSON.stringify(s)); });
  const owed = () => page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('derndee-state-v1')!).payouts)), before = await owed();
  await page.reload(); await tab(page, 'Campaigns'); await page.locator('.camp', { hasText: 'Sample noodle shop' }).click();
  for (const x of [/scans in 10 minutes/, /25 scans from one phone/, /25 scans far from the area/]) await expect(box).toContainText(x);
  expect(await owed()).toBe(before);
});
