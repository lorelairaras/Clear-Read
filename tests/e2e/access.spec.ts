import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { addGuide, GUIDE, openGuide, row } from './helpers';

const scan = async (page: Page, where: string) => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  expect(violations.map((item) => `${where}: ${item.id} ${item.nodes.map((node) => node.target.join(' ')).join(', ')}`)).toEqual([]);
};
const theme = (page: Page, name: string) => page.evaluate((value) => { document.documentElement.dataset.theme = value; }, name);

for (const name of ['light', 'dark', 'contrast']) {
  test(`automated accessibility checks, ${name} colors`, async ({ page }) => {
    // About twelve full-page scans and one text recognition. Slow machines need more than the usual limit.
    test.slow();
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await theme(page, name);
    await scan(page, 'empty library');
    await addGuide(page);
    await page.getByRole('button', { name: /scanned page/ }).click();
    await expect(row(page, 'Workshop Instructions')).toContainText('Needs review', { timeout: 30_000 });
    await theme(page, name);
    await scan(page, 'library');
    await row(page, GUIDE).getByRole('button', { name: /^Options/ }).click();
    await scan(page, 'options');
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: GUIDE, exact: true }).click();
    await page.locator('.block').first().getByRole('button', { name: /^Source and notes/ }).click();
    await scan(page, 'reader');
    for (const tool of ['Key details', 'Practice']) {
      await page.getByRole('button', { name: tool, exact: true }).click();
      await scan(page, tool);
      if (await page.locator('dialog[open]').count()) await page.keyboard.press('Escape');
    }
    for (const place of ['saved', 'settings', 'help', 'write', 'licenses', 'research']) {
      await page.goto(`./#/${place}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await scan(page, place);
    }
    await page.goto('./#/documents');
    await page.getByRole('link', { name: 'Check the text' }).click();
    await expect(page.getByRole('textbox')).toBeVisible();
    await scan(page, 'review');
  });
}

test('no sideways scrolling at 320 pixels with the largest text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openGuide(page);
  await page.evaluate(() => { document.documentElement.dataset.size = 'xl'; });
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await wide()).toBeLessThanOrEqual(0);
  await page.goto('./#/settings');
  expect(await wide()).toBeLessThanOrEqual(0);
  await page.goto('./#/documents');
  expect(await wide()).toBeLessThanOrEqual(0);
});

test('works with the keyboard only', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs a hardware keyboard');
  await addGuide(page);
  await page.keyboard.press('Home');
  const options = row(page, GUIDE).getByRole('button', { name: /^Options/ });
  await options.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(options).toBeFocused();
  await page.getByRole('link', { name: GUIDE, exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await page.getByRole('radio', { name: 'Compare' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Simplified' })).toBeChecked();
  await page.getByRole('button', { name: 'Focus' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Leave focus' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Reading settings' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Focus', exact: true })).toBeFocused();
});

test('Filipino menus set the page language and keep document text in its own language', async ({ page }) => {
  await openGuide(page);
  await page.getByRole('button', { name: 'Reading settings' }).click();
  await page.getByLabel('App language').selectOption('fil');
  await page.getByRole('button', { name: 'Tapos' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fil');
  await expect(page.locator('.source-text').first()).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('link', { name: 'Mga dokumento', exact: true })).toBeVisible();
});

test('headings, tables and key details of a Filipino document are marked as Filipino', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: /Filipino\)/ }).click();
  await page.getByRole('link', { name: /^Gabay sa/ }).click();
  await expect(page.locator('.doc-heading').first()).toHaveAttribute('lang', 'fil');
  await expect(page.locator('.outline ol')).toHaveAttribute('lang', 'fil');
  await page.getByRole('button', { name: 'Key details', exact: true }).click();
  await expect(page.locator('.passages li p').first()).toHaveAttribute('lang', 'fil');
});
