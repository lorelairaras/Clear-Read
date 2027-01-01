import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { addFiles, addGuide, counts, GUIDE, openGuide, row } from './helpers';

const addScan = (page: Page) => page.getByRole('button', { name: /scanned page/ }).click();
/** Holds back the language files, so a run stays in progress for as long as the test needs. */
async function holdOcr(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.context().route('**/vendor/ocr/*.gz', async (route) => { await gate; await route.continue().catch(() => undefined); });
  return release;
}

test('correcting scanned text adds a version and keeps the old one', async ({ page }) => {
  await page.goto('./');
  await addScan(page);
  await page.getByRole('link', { name: 'Check the text' }).click();
  await expect(page.getByRole('img', { name: /Picture of page 1/ })).toBeVisible();
  const editor = page.getByRole('textbox', { name: /Text of Page 1/ });
  const old = await editor.inputValue();
  await editor.fill('# WORKSHOP INSTRUCTIONS\n\n3. Review the safety guidelines.');
  page.once('dialog', (dialog) => void dialog.dismiss());
  await page.getByRole('link', { name: 'Saved' }).click();
  await expect(editor).toHaveValue(/Review the safety guidelines\./);
  await page.getByRole('button', { name: 'Save correction' }).click();
  await expect(page.getByText('Saved as text version 2.')).toBeVisible();
  await expect(page.locator('.badge')).toHaveText('Ready');
  expect((await counts(page)).versions).toBe(2);
  await page.getByText('Text versions (2)').click();
  await page.getByRole('link', { name: 'Version 1' }).click();
  await expect(page.getByText('You are reading text version 1, not the newest.')).toBeVisible();
  await expect(page.locator('.blocks')).toContainText(old.match(/Distribute the \w+/)![0]);
});

test('two tabs cannot overwrite each other’s correction', async ({ page, context }) => {
  await addGuide(page);
  await row(page, GUIDE).getByRole('button', { name: /^Options/ }).click();
  await page.getByRole('link', { name: 'Check the text' }).click();
  const editor = page.getByRole('textbox', { name: /Text of Part 1/ });
  await editor.fill('Mine.');
  const other = await context.newPage();
  await other.goto(page.url());
  await other.getByRole('textbox', { name: /Text of Part 1/ }).fill('Theirs.');
  await other.getByRole('button', { name: 'Save correction' }).click();
  await expect(other.getByText('Saved as text version 2.')).toBeVisible();
  await page.getByRole('button', { name: 'Save correction' }).click();
  await expect(page.getByText('changed in another tab')).toBeVisible();
  await expect(editor).toHaveValue('Mine.');
  expect((await counts(page)).versions).toBe(2);
});

test('stopping or deleting during reading leaves nothing behind', async ({ page }) => {
  const release = await holdOcr(page);
  await page.goto('./');
  await addScan(page);
  await expect(row(page, 'Workshop Instructions')).toContainText('Reading picture');
  await row(page, 'Workshop Instructions').getByRole('button', { name: /^Stop/ }).click();
  await expect(row(page, 'Workshop Instructions')).toContainText('Stopped');
  await row(page, 'Workshop Instructions').getByRole('button', { name: /^Try again/ }).click();
  await expect(row(page, 'Workshop Instructions')).toContainText('Reading picture');
  await row(page, 'Workshop Instructions').getByRole('button', { name: /^Options/ }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Understand a document');
  release();
  await page.waitForTimeout(3000);
  expect(await counts(page)).toMatchObject({ documents: 0, files: 0, versions: 0 });
});

test('a run cut off by a reload is reported, and another tab’s run is left alone', async ({ page, context }) => {
  const release = await holdOcr(page);
  await page.goto('./');
  await addScan(page);
  await expect(row(page, 'Workshop Instructions')).toContainText('Reading picture');
  const other = await context.newPage();
  await other.goto('./');
  await expect(row(other, 'Workshop Instructions')).toContainText('Reading picture');
  await other.waitForTimeout(500);
  await expect(row(other, 'Workshop Instructions')).toContainText('Reading picture');
  await other.close();
  await page.reload();
  await expect(row(page, 'Workshop Instructions')).toContainText('Reading stopped because the page was closed.');
  release();
  await row(page, 'Workshop Instructions').getByRole('button', { name: /^Try again/ }).click();
  await expect(row(page, 'Workshop Instructions')).toContainText('Needs review', { timeout: 30_000 });
});

test('a failed load is never shown as an empty library', async ({ page }) => {
  await page.addInitScript(() => { IDBFactory.prototype.open = () => { throw new DOMException('blocked', 'SecurityError'); }; });
  await page.goto('./');
  await expect(page.getByText('Your saved documents could not be opened.')).toBeVisible();
  await expect(page.getByText('Understand a document')).toHaveCount(0);
});

test('backup and restore bring everything back, and a bad backup changes nothing', async ({ page }) => {
  await openGuide(page);
  await page.locator('.block').first().getByRole('button', { name: /^Source and notes/ }).click();
  await page.getByRole('button', { name: /^Highlight:/ }).first().click();
  await expect(page.locator('.highlight').first()).toBeVisible();
  await page.goto('./#/settings');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup' }).click()]);
  const backup = readFileSync(await download.path());
  const before = await counts(page);
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByText('Everything was deleted.')).toBeVisible();
  expect((await counts(page)).documents).toBe(0);
  const broken = JSON.parse(backup.toString());
  broken.versions = [];
  await addFiles(page, [{ name: 'broken.json', buffer: Buffer.from(JSON.stringify(broken)) }]);
  await expect(page.getByText('This backup is missing files. Nothing was changed.')).toBeVisible();
  await addFiles(page, [{ name: 'other.json', buffer: Buffer.from('hello') }]);
  await expect(page.getByText('This is not a ClearRead backup file.')).toBeVisible();
  expect((await counts(page)).documents).toBe(0);
  await addFiles(page, [{ name: 'backup.json', buffer: backup }]);
  await expect(page.getByText('1 documents added, 0 already here.', { exact: false })).toBeVisible();
  const after = await counts(page);
  expect({ documents: after.documents, files: after.files, versions: after.versions, marks: after.marks }).toEqual({ documents: before.documents, files: before.files, versions: before.versions, marks: before.marks });
});

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' });
  test('the license page lists the software used, and opens with no connection', async ({ page, context }) => {
    await page.goto('./#/help');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.reload();
    await context.setOffline(true);
    await page.getByRole('link', { name: 'Software licenses' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Software licenses' })).toBeVisible();
    await page.getByText(/^leptonica/).click();
    await expect(page.getByText(/Copyright \(C\) 2001-2020 Leptonica/)).toBeVisible();
  });
  test('opens and reads with no connection', async ({ page, context }) => {
    await openGuide(page);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: GUIDE })).toBeVisible();
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: GUIDE })).toBeVisible();
    await expect(page.getByText('You are offline. Reading still works.')).toBeVisible();
    await expect(page.locator('.source-text').first()).toBeVisible();
  });
});

test('an open note survives a correction made in another tab', async ({ page, context }) => {
  await openGuide(page);
  await page.locator('.block').first().getByRole('button', { name: /^Source and notes/ }).click();
  await page.getByRole('button', { name: /^Add a note:/ }).first().click();
  await page.getByLabel('Your note').fill('My long note');
  const other = await context.newPage();
  await other.goto(page.url().replace(/#\/read\/([^?]+).*/, '#/review/$1?page=1'));
  await other.getByRole('textbox', { name: /Text of Part 1/ }).fill('Changed.');
  await other.getByRole('button', { name: 'Save correction' }).click();
  await expect(other.getByText('Saved as text version 2.')).toBeVisible();
  await expect(page.getByText('You are reading text version 1, not the newest.')).toBeAttached();
  await expect(page.getByLabel('Your note')).toHaveValue('My long note');
  page.once('dialog', (dialog) => void dialog.dismiss());
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Your note')).toHaveValue('My long note');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.note-text')).toHaveText('My long note');
  await page.getByRole('link', { name: 'Go to the newest version' }).click();
  await expect(page.locator('.source-text').first()).toContainText('Changed.');
});

test('a broken link and a failed backup are explained', async ({ page }) => {
  await page.goto('./#/read/%');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await addGuide(page);
  await page.goto('./#/settings');
  await page.evaluate(() => { JSON.stringify = () => { throw new RangeError('Invalid string length'); }; });
  await page.getByRole('button', { name: 'Save a backup' }).click();
  await expect(page.getByText('The backup could not be saved. Nothing was changed.')).toBeVisible();
});
