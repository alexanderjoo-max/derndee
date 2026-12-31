import { expect, test } from '@playwright/test';

test('a walker signs up in Thai and an admin approves them', async ({ page }) => {
  await page.goto('th/walk/'); await page.getByRole('button', { name: 'เริ่มสมัคร' }).click();
  const next = page.getByRole('button', { name: 'ถัดไป' });
  await page.getByRole('button', { name: 'ไลน์' }).click(); await next.click();
  await next.click(); await expect(page.getByRole('alert')).toHaveText('กรอกชื่อ');
  await page.getByLabel('ชื่อหรือชื่อเล่น').fill('ป้าทดสอบ'); await page.getByRole('checkbox').check(); await next.click();
  await page.getByLabel('ค้นหาเขตหรือแขวง').fill('ปทุมวัน'); await page.getByRole('button', { name: 'ลุมพินี' }).click(); await page.getByRole('button', { name: 'วังใหม่' }).click(); await next.click();
  await page.getByRole('button', { name: 'ทุกวัน' }).click(); await next.click();
  await page.getByRole('button', { name: 'การ์ดคูปอง QR' }).click(); await next.click();
  await page.getByLabel('เบอร์พร้อมเพย์').fill('1234567890123'); await next.click(); await expect(page.getByRole('alert')).toContainText('081');
  await page.getByLabel('เบอร์พร้อมเพย์').fill('081 234 5678'); await next.click();
  await page.getByRole('checkbox').check(); await page.getByRole('button', { name: 'สมัครให้เสร็จ' }).click();
  await expect(page.getByRole('heading', { name: 'สมัครเสร็จแล้ว' })).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('0812345678');
  await page.goto('th/admin/'); const card = page.locator('li', { hasText: 'ป้าทดสอบ' });
  await card.getByRole('button', { name: 'ดูข้อมูลส่วนตัว' }).click(); await expect(card).toContainText('5678');
  await card.getByRole('button', { name: 'อนุมัติ', exact: true }).click(); await expect(card).toHaveCount(0);
});

test('assisted sign-up records who helped', async ({ page }) => {
  await page.goto('en/assist/'); const next = page.getByRole('button', { name: 'Next' });
  await page.getByLabel('Your name').fill('Agent One'); await page.getByLabel(/Association/).fill('Sample group'); await next.click();
  await page.getByLabel('Name or nickname').fill('Helped Walker'); await page.getByRole('checkbox').check(); await next.click();
  await page.getByLabel('Find a district or area').fill('Silom'); await page.getByLabel('Find a district or area').fill('Si Lom'); await page.getByRole('button', { name: 'Si Lom' }).click(); await next.click(); await next.click();
  await page.getByRole('button', { name: 'Flyer' }).click(); await next.click(); await page.getByLabel(/PromptPay/).fill('0812345678'); await next.click();
  await page.getByRole('checkbox', { name: /read this aloud/ }).check(); await page.getByRole('button', { name: 'Finish sign-up' }).click();
  await page.goto('en/admin/'); const card = page.locator('li', { hasText: 'Helped Walker' }); await card.getByRole('button', { name: /personal details/ }).click();
  await expect(card).toContainText('Agent One, Sample group');
});
