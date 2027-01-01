import { expect, test } from '@playwright/test';
import { counts, GUIDE, openGuide, row } from './helpers';

test('changed words are marked, hard words get a short meaning, and both can be turned off', async ({ page }) => {
  await openGuide(page);
  await page.getByRole('link', { name: 'Next' }).click();
  const block = page.locator('.block').filter({ hasText: 'Any person residing' });
  const simple = block.locator('.simple-text');
  await expect(simple.locator('.changed-word')).toHaveText(['living', 'get', 'before']);
  await expect(simple).toContainText('written consent [permission] from a parent');
  await expect(block.locator('.source-text')).not.toContainText('[permission]');
  await expect(page.locator('.simple-note')).toContainText('Small words in [brackets] were added by ClearRead');
  await block.getByRole('button', { name: /^Source and notes/ }).click();
  await expect(block.locator('.source-details')).toContainText('Meanings added by ClearRead: consent [permission]');
  await page.getByRole('button', { name: 'Reading settings' }).click();
  await page.getByLabel('Mark changed words').uncheck();
  await page.getByLabel('Show short meanings').uncheck();
  await expect(page.locator('.changed-word, .hint')).toHaveCount(0);
  await expect(simple).toContainText('must get written consent from a parent or guardian before submitting the form.');
  await page.reload();
  await expect(simple).toContainText('before submitting');
  await expect(page.locator('.changed-word, .hint')).toHaveCount(0);
});

test('compare, check the source, mark, resume and delete', async ({ page }) => {
  await openGuide(page);
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.locator('.page-label')).toHaveText('Part 2 of 4');
  const block = page.locator('.block').filter({ hasText: 'Membership is free' });
  await expect(block.locator('.source-text')).toContainText('Applicants shall provide proof of residence unless applying for a temporary visitor pass.');
  await expect(block.locator('.simple-text')).toContainText('Applicants must provide proof of residence unless applying for a temporary visitor pass.');

  await block.getByRole('button', { name: /^Source and notes/ }).click();
  await expect(block.locator('.source-details')).toContainText('Part 2 · Membership');
  await expect(block.locator('.changes')).toContainText('“shall” became “must”');
  await block.getByRole('button', { name: /^Bookmark: Applicants shall/ }).click();
  await expect(block.getByRole('button', { name: /^Bookmark: Applicants shall/ })).toHaveAttribute('aria-pressed', 'true');
  await block.getByRole('button', { name: /^Add a note: Applicants shall/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toContainText('Write a note first.');
  await page.getByLabel('Your note').fill('Ask which proof they accept');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(block.locator('.note-text')).toHaveText('Ask which proof they accept');
  expect((await counts(page)).marks).toBe(2);

  await page.locator('.block').filter({ hasText: 'Applications shall be submitted' }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await page.goto('./#/documents');
  await page.reload();
  await page.locator('a.continue').click();
  await expect(page.locator('.resumed')).toContainText('Part 2 of 4');
  await expect(page.locator('.page-label')).toHaveText('Part 2 of 4');

  await page.goto('./#/saved');
  await expect(page.locator('.marks > li')).toHaveCount(2);
  await page.goto('./#/documents');
  await row(page, GUIDE).getByRole('button', { name: /^Options for/ }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('cannot be undone');
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Understand a document');
  expect(await counts(page)).toMatchObject({ documents: 0, files: 0, versions: 0, marks: 0, positions: 0, reports: 0 });
});

test('key details lead to the right passage, and questions admit when nothing is found', async ({ page }) => {
  await openGuide(page);
  await page.getByRole('button', { name: 'Key details', exact: true }).click();
  const fee = page.locator('.passages li').filter({ hasText: 'A late fee of PHP 5 per day' });
  await fee.first().getByRole('button').click();
  await expect(page.locator('.page-label')).toHaveText('Part 3 of 4');
  await expect(page.locator('.source-text .located')).toContainText('A late fee of PHP 5 per day shall accrue');
  await expect(page.locator('.source-text .located')).toBeInViewport();

  if (!(await page.getByRole('button', { name: 'Ask', exact: true }).isVisible())) await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await page.getByLabel('What do you want to know?').fill('How much is a replacement card?');
  await page.getByRole('button', { name: 'Search the document' }).click();
  await expect(page.locator('.passages li').first()).toContainText('A replacement card costs PHP 50.');
  await page.getByLabel('What do you want to know?').fill('Is there a swimming pool?');
  await page.getByRole('button', { name: 'Search the document' }).click();
  await expect(page.getByText('No passage uses these words.')).toBeVisible();
  await expect(page.locator('.passages li')).toHaveCount(0);
});

test('reading settings apply at once and stay after a reload', async ({ page }) => {
  await openGuide(page);
  const size = () => page.locator('.reading-text').first().evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
  const before = await size();
  await page.getByRole('button', { name: 'Reading settings' }).click();
  await page.getByRole('radio', { name: 'Extra large' }).check({ force: true });
  await page.getByRole('radio', { name: 'High contrast' }).check({ force: true });
  await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click();
  expect(await size()).toBeGreaterThan(before * 1.4);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'contrast');
  expect(await size()).toBeGreaterThan(before * 1.4);
});

test('practice gives feedback from the source', async ({ page }) => {
  await openGuide(page);
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  const question = page.locator('.practice').first();
  await question.getByRole('button', { name: 'Check' }).click();
  await expect(question).toContainText('Choose an answer first.');
  await question.getByRole('radio').first().check();
  await question.getByRole('button', { name: 'Check' }).click();
  await expect(question.getByText(/that is what the document says|Not quite/)).toBeVisible();
});
