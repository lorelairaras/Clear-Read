import { expect, type Page } from '@playwright/test';

export const GUIDE = 'Community Library Membership Guide';
export const row = (page: Page, name: string) => page.locator('ul.documents > li').filter({ hasText: name });

export async function addFiles(page: Page, files: { name: string; mimeType?: string; buffer: Buffer }[]) {
  await page.locator('input[type=file]').first().setInputFiles(files.map((file) => ({ mimeType: 'application/octet-stream', ...file })));
}
export async function addGuide(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: GUIDE }).click();
  await expect(row(page, GUIDE)).toContainText('Ready');
}
export async function openGuide(page: Page) {
  await addGuide(page);
  await page.getByRole('link', { name: GUIDE, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: GUIDE })).toBeVisible();
}
/** Number of records in each store, read straight from the database and not from the screen. */
export const counts = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<Record<string, number>>((resolve, reject) => {
        const open = indexedDB.open('clearread');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const names = [...open.result.objectStoreNames];
          const tx = open.result.transaction(names);
          const out: Record<string, number> = {};
          for (const name of names) { const request = tx.objectStore(name).count(); request.onsuccess = () => { out[name] = request.result; }; }
          tx.oncomplete = () => { open.result.close(); resolve(out); };
        };
      }),
  );
/** Opens a reading tool by name. On a phone the less common ones are inside "More". */
export async function pressTool(page: Page, name: string) {
  const more = page.getByRole('button', { name: 'More', exact: true });
  const direct = page.getByRole('button', { name, exact: true });
  await expect(direct.or(more).first()).toBeVisible();
  if (await direct.first().isVisible()) return direct.first().press('Enter');
  await more.press('Enter');
  await page.getByRole('dialog').getByRole('button', { name: new RegExp(`^${name}`) }).press('Enter');
}
