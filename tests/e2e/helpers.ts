import { expect, type Page } from '@playwright/test';
/** Books a campaign from the map, the way a shop owner would. */
export async function book(page: Page, headline = 'Second bowl half price') {
  await page.goto('en/map/?area=TH100703');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { name: 'What should they carry?' })).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByLabel(/Walkers each day/).fill('3'); await page.getByLabel(/Number of days/).fill('1');
  await expect(page.locator('[data-total]')).toHaveAttribute('data-total', String(600 * 230));
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click(); await expect(page.getByRole('alert')).toHaveText('Write a headline for the card.');
  await page.getByLabel('Headline').fill(headline); await page.getByRole('checkbox', { name: /help with the design/ }).check();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByLabel('Business name').fill('Test Noodles'); await page.getByLabel(/Phone, email/).fill('shop@example.com'); await page.getByLabel(/What are you advertising/).selectOption('food');
  await page.getByRole('button', { name: 'Send for checking' }).click();
  await expect(page.getByRole('heading', { name: 'Campaign sent' })).toBeVisible();
}
export const tab = (page: Page, name: string) => page.locator('.tabs').getByRole('button', { name, exact: true }).click();
/** Booked, approved, paid and offered to walkers, all through the screens. Returns the business's campaign link. */
export async function offered(page: Page) {
  await book(page); await page.getByRole('link', { name: 'See my campaign' }).click(); const mine = page.url();
  await page.goto('en/admin/'); await page.getByLabel(/Bonus per coupon/).fill('5'); await page.getByRole('button', { name: 'Approve' }).first().click();
  await page.goto(mine); await page.getByRole('button', { name: 'Use a sample slip' }).click();
  await page.goto('en/admin/'); await page.getByRole('button', { name: 'Confirm payment' }).click(); await page.getByRole('button', { name: 'Match walkers' }).click();
  await page.getByRole('button', { name: /Offer to the best 3/ }).click();
  await expect(page.locator('.cover')).toContainText('0 accepted, 3 held, 3 needed');
  return mine;
}
