import { expect, test } from '@playwright/test';

test('compares runs only when they can be compared', async ({ page }) => {
  await page.goto('./#/research');
  await expect(page.getByText('No runs to compare yet')).toBeVisible();
  const run = async (set: string, method: string, total: number) => {
    await page.getByLabel('Test set').selectOption(set);
    await page.getByLabel('Method').selectOption(method);
    await page.getByRole('button', { name: 'Run the test' }).click();
    await expect(page.locator('.research section > details')).toHaveCount(total);
  };
  await run('development', 'original', 1);
  await run('development', 'checked', 2);
  await run('held-out', 'checked', 3);
  const pick = async (label: string, text: RegExp) => {
    const select = page.getByLabel(label);
    const value = await select.locator('option').filter({ hasText: text }).first().getAttribute('value');
    await select.selectOption(value!);
  };
  await pick('Baseline run', /Original text.*Development/);
  await pick('Candidate run', /Rules with.*Development/);
  await expect(page.getByRole('row', { name: /Sentences given simpler wording/ }).first()).toContainText('0 of');
  await pick('Candidate run', /Held-out/);
  await expect(page.getByText('These runs used different test sets, so their scores cannot be compared.')).toBeVisible();
});
