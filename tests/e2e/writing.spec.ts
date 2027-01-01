import { expect, test } from '@playwright/test';

test('finds slips and hard wording, changes only what is chosen, and can undo', async ({ page }) => {
  await page.goto('./#/write');
  const area = page.getByLabel('Your text');
  await expect(page.getByRole('button', { name: 'Check my text' })).toBeDisabled();
  const start = 'Please send the the form. Applicants must obtain an ID prior to filing. I will recieve it.';
  await area.fill(start);
  await page.getByRole('button', { name: 'Check my text' }).click();
  await expect(page.getByRole('heading', { name: '4 suggestions' })).toBeFocused();
  await expect(area).toHaveValue(start);

  await page.getByRole('button', { name: 'Change to “before”: prior to' }).click();
  await expect(area).toHaveValue('Please send the the form. Applicants must obtain an ID before filing. I will recieve it.');
  await expect(page.getByRole('heading', { name: '3 suggestions' })).toBeVisible();
  await page.getByRole('button', { name: 'Fix all 2 slips' }).click();
  await expect(area).toHaveValue('Please send the form. Applicants must obtain an ID before filing. I will receive it.');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(area).toHaveValue(/the the form.*recieve/);
  await page.getByRole('button', { name: 'Ignore: recieve' }).click();
  await expect(page.getByRole('heading', { name: '2 suggestions' })).toBeVisible();
  await page.getByRole('button', { name: 'Show in my text: the the' }).click();
  expect(await area.evaluate((element: HTMLTextAreaElement) => element.value.slice(element.selectionStart, element.selectionEnd))).toBe('the the');

  await area.press('End');
  await area.pressSequentially(' More.');
  await expect(page.getByText('You changed the text. Check it again to update this list.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Change to “the”/ })).toBeDisabled();
});

test('keeps the text between pages, stores nothing, and sends nothing', async ({ page }) => {
  const requests: string[] = [];
  await page.goto('./#/write');
  await expect(page.getByRole('heading', { level: 1, name: 'Check my writing' })).toBeVisible();
  page.on('request', (request) => requests.push(request.url() + (request.postData() ?? '')));
  await page.getByLabel('Your text').fill('My secret plan is is here. It is a easy plan.');
  await page.getByRole('button', { name: 'Check my text' }).click();
  await page.getByRole('link', { name: 'Help and privacy' }).click();
  await page.getByRole('link', { name: 'Writing' }).click();
  await expect(page.getByLabel('Your text')).toHaveValue(/secret plan/);
  expect(requests.join(' ')).not.toContain('secret');
  expect(requests.filter((url) => !url.startsWith('http://localhost:4317/'))).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))).not.toContain('secret');
});

test('later typing can always be brought back after undo, and ignoring one leaves the others', async ({ page }) => {
  await page.goto('./#/write');
  const area = page.getByLabel('Your text');
  await area.fill('Send the the form.\nPlease bring now  a pen.\nPlease take along  your ID card.');
  await page.getByRole('button', { name: 'Check my text' }).click();
  await page.getByRole('button', { name: /^Ignore: now/ }).click();
  await expect(page.getByRole('heading', { name: '2 suggestions' })).toBeVisible();
  await expect(page.locator('.findings > li').nth(1)).toBeFocused();
  await page.getByRole('button', { name: 'Change to “the”: the the' }).click();
  await area.press('End');
  await area.pressSequentially(' New words.');
  await page.getByRole('button', { name: 'Check again' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(area).toHaveValue(/Send the the form/);
  await page.getByRole('button', { name: 'Redo' }).click();
  await expect(area).toHaveValue(/Send the form.*New words/s);
});

test('long text is never cut, and a suggestion near the end can be shown', async ({ page }) => {
  await page.goto('./#/write');
  const area = page.getByLabel('Your text');
  const start = 'This line is fine as it is.\n'.repeat(150);
  await area.fill(`${start}Send the the form.\n${start}`);
  await page.getByRole('button', { name: 'Check my text' }).click();
  await page.getByRole('button', { name: 'Show in my text: the the' }).click();
  const place = await area.evaluate((element: HTMLTextAreaElement) => (element.scrollTop + element.clientHeight / 2) / element.scrollHeight);
  expect(Math.abs(place - 0.5)).toBeLessThan(0.03);
  await area.fill('word '.repeat(10_001));
  await expect(page.getByText(/too long to check/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Check again' })).toBeDisabled();
  expect((await area.inputValue()).length).toBe(50_005);
});

test('an empty page offers an example, which can be undone', async ({ page }) => {
  await page.goto('./#/write');
  await expect(page.getByRole('heading', { name: 'What it looks for' })).toBeVisible();
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(page.getByRole('heading', { name: '4 suggestions' })).toBeFocused();
  await expect(page.getByText('Words: 22. Sentences: 2.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('Your text')).toHaveValue('');
  await expect(page.getByRole('heading', { name: 'What it looks for' })).toBeFocused();
});
