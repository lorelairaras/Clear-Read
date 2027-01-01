import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { addGuide, GUIDE, row } from './helpers';

/**
 * The visual rules of WCAG 2.2 at level AAA that software can measure:
 * 1.4.6 contrast of 7 to 1 (4.5 for large text), 2.5.5 targets of 44 by 44 pixels,
 * 1.4.8 lines of at most 80 characters, line spacing of at least 1.5, and text that is not justified.
 */
const problems = async (page: Page, where: string) => {
  const axe = await new AxeBuilder({ page }).withRules(['color-contrast', 'color-contrast-enhanced']).analyze();
  const contrast = axe.violations.flatMap((rule) => rule.nodes.map((node) => `${where}: contrast ${node.any[0]?.data?.contrastRatio} ${node.target.join(' ')}`));
  const layout = await page.evaluate(() => {
    const out: string[] = [];
    const scope = document.querySelector('dialog[open]') ?? document.body;
    const name = (element: Element) => `${element.tagName.toLowerCase()}.${element.className} "${(element.textContent ?? '').trim().slice(0, 30)}"`;
    const shown = (element: Element) => {
      const box = element.getBoundingClientRect();
      return element.checkVisibility({ visibilityProperty: true, opacityProperty: false }) && box.width > 2 && box.height > 2 && !element.closest('.sr-only');
    };
    for (const element of scope.querySelectorAll<HTMLElement>('a[href], button, select, textarea, input, summary')) {
      if (!shown(element) || (element as HTMLButtonElement).disabled) continue;
      // A link inside a sentence is excused by the rule. A box with a label can be pressed anywhere on the label.
      const parent = element.parentElement!;
      const inSentence = element.matches('a') && getComputedStyle(element).display === 'inline' && [...parent.childNodes].some((node) => node.nodeType === 3 && /\p{L}{2}/u.test(node.textContent ?? ''));
      if (inSentence) continue;
      const box = (element.matches('input[type=radio], input[type=checkbox]') ? (element.closest('label') ?? element) : element).getBoundingClientRect();
      if (box.height < 43.5 || box.width < 43.5) out.push(`target ${Math.round(box.width)}x${Math.round(box.height)} ${name(element)}`);
    }
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    const blocks = new Set<Element>();
    while (walker.nextNode()) {
      if (!/\p{L}/u.test(walker.currentNode.textContent ?? '')) continue;
      let element = walker.currentNode.parentElement!;
      if (element.closest('noscript, script, style')) continue;
      while (getComputedStyle(element).display.startsWith('inline') && element.parentElement) element = element.parentElement;
      if (!element.closest('.license-text, script, style, noscript, option, select, textarea') && shown(element)) blocks.add(element);
    }
    for (const element of blocks) {
      const style = getComputedStyle(element);
      if (style.textAlign === 'justify') out.push(`justified ${name(element)}`);
      const range = document.createRange();
      const lines = new Map<number, number>();
      const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let count = 0;
      while (texts.nextNode()) {
        const node = texts.currentNode as Text;
        if (!node.parentElement!.checkVisibility() || node.parentElement!.closest('.sr-only')) continue;
        for (let at = 0; at < node.length && count < 1500; at++, count++) {
          range.setStart(node, at); range.setEnd(node, at + 1);
          const box = range.getClientRects()[0];
          if (!box || !box.width) continue;
          const middle = Math.round((box.top + box.bottom) / 2);
          const key = [...lines.keys()].find((line) => Math.abs(line - middle) < parseFloat(style.fontSize) / 2) ?? middle;
          lines.set(key, (lines.get(key) ?? 0) + 1);
        }
      }
      const longest = Math.max(0, ...lines.values());
      if (longest > 80) out.push(`line of ${longest} characters ${name(element)}`);
      // Spacing counts for running text, not for headings and button labels of two lines.
      const spacing = parseFloat(style.lineHeight) / parseFloat(style.fontSize);
      if (lines.size > 1 && !element.closest('h1, h2, h3, h4, h5, h6, button, nav, label') && spacing < 1.499) out.push(`line spacing ${spacing.toFixed(2)} ${name(element)}`);
    }
    return out;
  });
  return [...new Set([...contrast, ...layout.map((item) => `${where}: ${item}`)])];
};
const theme = (page: Page, name: string) => page.evaluate((value) => { document.documentElement.dataset.theme = value; }, name);

for (const name of ['light', 'dark', 'contrast']) {
  test(`strictest visual rules, ${name} colors`, async ({ page }) => {
    test.slow();
    const found: string[] = [];
    const check = async (where: string) => { await theme(page, name); await page.evaluate(() => document.fonts.ready); found.push(...(await problems(page, where))); };
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await check('empty library');
    await addGuide(page);
    await page.getByRole('button', { name: /scanned page/ }).click();
    await expect(row(page, 'Workshop Instructions')).toContainText('Needs review', { timeout: 30_000 });
    await check('library');
    await row(page, GUIDE).getByRole('button', { name: /^Options/ }).click();
    await check('options');
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: GUIDE, exact: true }).click();
    await page.getByRole('link', { name: 'Next' }).click();
    await expect(page.locator('.page-label')).toHaveText('Part 2 of 4');
    await page.locator('.block').first().getByRole('button', { name: /^Source and notes/ }).click();
    await page.locator('.source-details').getByRole('button', { name: /^Highlight/ }).first().click();
    await check('compare');
    for (const view of ['Original', 'Simplified']) { await page.getByRole('radio', { name: view }).check({ force: true }); await check(view); }
    for (const tool of ['Key details', 'Ask', 'Find', 'Words', 'Notes', 'Practice', 'Local AI']) {
      await page.getByRole('button', { name: tool, exact: true }).click();
      if (tool === 'Ask') {
        await page.getByLabel('What do you want to know?').fill('How much is a replacement card?');
        await page.getByRole('button', { name: 'Search the document' }).click();
      }
      await check(tool);
      if (await page.locator('dialog[open]').count()) await page.keyboard.press('Escape');
    }
    await page.getByRole('button', { name: 'Reading settings' }).click();
    await page.getByRole('radio', { name: 'Wide' }).check({ force: true });
    await page.getByRole('radio', { name: 'Small', exact: true }).check({ force: true });
    await page.getByRole('radio', { name: 'Close' }).check({ force: true });
    await check('reading settings');
    await page.keyboard.press('Escape');
    await check('widest, smallest and closest text');
    await page.getByRole('button', { name: 'Focus' }).click();
    await check('focus mode');
    for (const place of ['saved', 'settings', 'help', 'write', 'licenses', 'research']) {
      await page.goto(`./#/${place}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      if (place === 'write') {
        await page.getByRole('textbox').first().fill('I recieve the the letter prior to the meeting.');
        await page.getByRole('button', { name: 'Check my text' }).click();
      }
      await check(place);
    }
    await page.goto('./#/documents');
    await page.getByRole('link', { name: 'Check the text' }).click();
    await expect(page.getByRole('textbox')).toBeVisible();
    await check('review');
    expect(found).toEqual([]);
  });
}
