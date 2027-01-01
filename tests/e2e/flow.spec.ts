import { expect, test } from '@playwright/test';
import { addGuide, GUIDE, row } from './helpers';

test('a new document can be opened at once from the message that it is ready', async ({ page }) => {
  await addGuide(page);
  await page.getByRole('link', { name: /Ready to read.*Read now/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: GUIDE })).toBeVisible();
});

test('ready-made questions show sentences from the document, and only kinds it has', async ({ page }) => {
  await addGuide(page);
  await page.getByRole('link', { name: GUIDE, exact: true }).click();
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  const costs = page.getByRole('button', { name: 'What are the amounts?' });
  await costs.click();
  await expect(costs).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.passages li').first()).toContainText('Membership is free.');
  await page.getByLabel('What do you want to know?').fill('How much is a replacement card?');
  await expect(costs).toBeHidden();
  await expect(page.locator('.passages li')).toHaveCount(0);
  await page.getByRole('button', { name: 'Search the document' }).click();
  await expect(page.locator('.passages li').first()).toContainText('PHP 50');
});

test('the last page says it is the end and offers what to do next', async ({ page }) => {
  await addGuide(page);
  const address = (await page.getByRole('link', { name: GUIDE, exact: true }).getAttribute('href'))!;
  await page.goto(`./${address}`);
  await expect(page.getByRole('heading', { level: 1, name: GUIDE })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'You reached the end' })).toHaveCount(0);
  await page.goto(`./${address}?page=4`);
  await expect(page.getByRole('heading', { name: 'You reached the end' })).toBeVisible();
  await page.getByRole('button', { name: 'Try practice questions' }).click();
  await expect(page.getByRole('heading', { name: 'Practice', exact: true })).toBeVisible();
});

test('on a phone every tool is still reachable, and closing focus returns to the same button', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the small-screen layout');
  await addGuide(page);
  await page.getByRole('link', { name: GUIDE, exact: true }).click();
  const more = page.getByRole('button', { name: 'More', exact: true });
  for (const name of ['Find', 'Words', 'Notes', 'Practice', 'Local AI']) {
    await more.click();
    await page.getByRole('dialog').getByRole('button', { name: new RegExp(`^${name}`) }).click();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
  }
  await more.click();
  await page.getByRole('dialog').getByRole('button', { name: /^Reading settings/ }).click();
  await expect(page.getByRole('heading', { name: 'Reading settings' })).toBeVisible();
  await page.keyboard.press('Escape');
  await more.click();
  await page.getByRole('dialog').getByRole('button', { name: /^Focus/ }).click();
  await page.getByRole('button', { name: 'Leave focus' }).click();
  await expect(more).toBeFocused();
});

test('printing with a tool open shows the document and not the tool', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs room for the side panel');
  await page.emulateMedia({ colorScheme: 'dark' });
  await addGuide(page);
  await page.getByRole('link', { name: GUIDE, exact: true }).click();
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  // Paper is narrower than the screen, which turns the side panel into a dialog.
  await page.setViewportSize({ width: 800, height: 1000 });
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  await expect(page.locator('dialog[open]')).toBeHidden();
  await expect(page.getByText('This guide is a made-up example').first()).toBeVisible();
});

test('a document with unsure words is not called ready to read', async ({ page, isMobile }) => {
  test.skip(isMobile, 'text recognition is slow here, and the page is the same');
  await page.goto('./');
  await page.getByRole('button', { name: /Workshop Instructions/ }).click();
  await expect(row(page, 'Workshop Instructions')).toContainText(/Ready|Needs review/, { timeout: 40_000 });
  const ready = (await row(page, 'Workshop Instructions').innerText()).includes('Ready');
  await expect(page.getByText('Ready to read')).toHaveCount(ready ? 1 : 0);
});
