import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { addGuide, GUIDE, pressTool } from './helpers';

const shown = (page: Page) => page.evaluate(() => { const style = getComputedStyle(document.documentElement); return [style.color, style.backgroundColor]; });
const pick = async (page: Page) => {
  await page.goto('./#/settings');
  await page.getByRole('radio', { name: 'My own' }).check({ force: true });
};

test('a reader can pick any text and background color, and it stays', async ({ page }) => {
  await pick(page);
  expect(await shown(page)).toEqual(['rgb(58, 58, 58)', 'rgb(246, 246, 244)']);
  await expect(page.getByText('try a soft pair')).toHaveCount(0);
  await page.getByRole('button', { name: 'Pure white on black' }).click();
  await expect(page.getByText('try a soft pair')).toBeVisible();
  expect(await shown(page)).toEqual(['rgb(255, 255, 255)', 'rgb(0, 0, 0)']);
  await page.getByLabel('Text color').fill('#003300');
  await page.getByLabel('Background color').fill('#ffffcc');
  await expect(page.getByText(/^Contrast: 1\d\.\d to 1\. This is strong\./)).toBeVisible();
  expect(await shown(page)).toEqual(['rgb(0, 51, 0)', 'rgb(255, 255, 204)']);
  await page.reload();
  await expect(page.getByLabel('Text color')).toHaveValue('#003300');
  expect(await shown(page)).toEqual(['rgb(0, 51, 0)', 'rgb(255, 255, 204)']);
  await page.getByRole('button', { name: 'Use the standard settings' }).click();
  await expect(page.getByLabel('Text color')).toHaveCount(0);
  expect(await shown(page)).not.toContain('rgb(255, 255, 204)');
});

test('colors that are too close never make the app unreadable', async ({ page }) => {
  await pick(page);
  await page.getByLabel('Background color').fill('#ffffff');
  await page.getByLabel('Text color').fill('#ffffff');
  await expect(page.getByText(/too close to read, so the text is shown in black/)).toBeVisible();
  expect(await shown(page)).toEqual(['rgb(0, 0, 0)', 'rgb(255, 255, 255)']);
  await page.getByRole('button', { name: 'Make the text stronger' }).click();
  await expect(page.getByText(/This is strong\./)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Make the text stronger' })).toHaveCount(0);
  await expect(page.getByLabel('Text color')).toBeFocused();
  await page.getByLabel('Background color').fill('#808080');
  await expect(page.getByText('For stronger text, pick a lighter or a darker background.')).toBeVisible();
});

test('only the two colors are used on every screen, and printing ignores them', async ({ page }) => {
  test.slow();
  await pick(page);
  await page.getByRole('button', { name: 'Yellow on dark blue' }).click();
  await expect(page.getByRole('button', { name: 'Yellow on dark blue' })).toHaveAttribute('aria-pressed', 'true');
  await addGuide(page);
  const found: string[] = [];
  const look = async (where: string) => {
    found.push(...await page.evaluate((name) => {
      const out: string[] = [];
      const allowed = ['rgb(255, 233, 138)', 'rgb(11, 31, 58)', 'rgba(0, 0, 0, 0)'];
      for (const element of document.querySelectorAll<HTMLElement>('body *')) {
        if (!element.checkVisibility() || element.closest('svg, .own-colors .choices, .sr-only')) continue;
        const style = getComputedStyle(element);
        for (const color of [style.color, style.backgroundColor]) if (!allowed.includes(color)) out.push(`${name}: ${color} ${element.tagName.toLowerCase()}.${element.className}`);
      }
      return out;
    }, where));
    const axe = await new AxeBuilder({ page }).withRules(['color-contrast-enhanced']).analyze();
    found.push(...axe.violations.flatMap((rule) => rule.nodes.map((node) => `${where}: contrast ${node.target.join(' ')}`)));
  };
  await look('library');
  await page.getByRole('link', { name: GUIDE, exact: true }).click();
  for (const tool of ['Key details', 'Practice']) { await pressTool(page, tool); await look(tool); if (await page.locator('dialog[open]').count()) await page.keyboard.press('Escape'); }
  await page.emulateMedia({ media: 'print' });
  expect(await shown(page)).toEqual(['rgb(0, 0, 0)', 'rgb(255, 255, 255)']);
  await page.emulateMedia({ media: 'screen' });
  for (const place of ['settings', 'write', 'help', 'saved', 'research']) {
    await page.goto(`./#/${place}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    if (place === 'write') await page.getByRole('button', { name: 'Try an example' }).click();
    await look(place);
  }
  expect([...new Set(found)]).toEqual([]);
});

test('the background is right from the first moment, even before the app has loaded', async ({ page }) => {
  await pick(page);
  await page.getByRole('button', { name: 'Pure white on black' }).click();
  await page.route(/\/assets\/index-.*\.js$/, () => { /* never answered: the app does not start */ });
  await page.goto('./?slow', { waitUntil: 'commit' });
  await expect.poll(async () => (await shown(page))[1]).toBe('rgb(0, 0, 0)');
  await expect(page.locator('#root')).toBeEmpty();
});

test('marks and controls are drawn with lines, not only with a fill', async ({ page }) => {
  await pick(page);
  await page.getByLabel('Background color').fill('#000099');
  await page.getByLabel('Text color').fill('#ffffff');
  await page.getByLabel('Mark changed words').uncheck();
  const white = 'rgb(255, 255, 255)';
  await expect(page.getByLabel('Mark changed words')).toHaveCSS('border-top-color', white);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', 'rgb(0, 0, 153)');
  await page.goto('./#/write');
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(page.locator('.findings mark').first()).toHaveCSS('border-bottom-color', white);
  await expect(page.getByRole('button', { name: 'Redo' })).toHaveCSS('border-top-style', 'dashed');
});
