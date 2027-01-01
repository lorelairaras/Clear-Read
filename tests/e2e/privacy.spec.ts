import { expect, test, type Page } from '@playwright/test';
import { addFiles, openGuide, row } from './helpers';

test('nothing leaves the site during normal use, and the page itself blocks it', async ({ page, baseURL }) => {
  const outside: string[] = [];
  page.on('request', (request) => { if (/^https?:/.test(request.url()) && !request.url().startsWith(baseURL!)) outside.push(request.url()); });
  const posts: string[] = [];
  page.on('request', (request) => { if (request.method() !== 'GET') posts.push(request.url()); });
  await openGuide(page);
  await page.goto('./');
  await page.getByRole('button', { name: /scanned page/ }).click();
  await expect(row(page, 'Workshop Instructions')).toContainText('Needs review', { timeout: 30_000 });
  await page.goto('./#/settings');
  await page.goto('./#/research');
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.research details')).toHaveCount(1);
  expect(outside).toEqual([]);
  expect(posts).toEqual([]);
  const blocked = await page.evaluate(() => fetch('https://example.com/', { method: 'POST', body: 'text' }).then(() => 'sent', () => 'blocked'));
  expect(blocked).toBe('blocked');
});

const SOURCE = 'You must bring an ID unless you are a member. The fee is PHP 50. Doors open at 9 a.m.';
async function withModel(page: Page, claims: unknown, delay = 0) {
  await page.route('http://localhost:11434/**', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
    const json = route.request().url().endsWith('/api/tags') ? { models: [{ name: 'gpt-oss:120b-cloud', remote_host: 'https://ollama.com' }, { name: 'renamed', remote_model: 'big' }, { name: 'stand-in:test' }] } : { message: { content: typeof claims === 'string' ? claims : JSON.stringify({ claims }) } };
    if (!route.request().url().endsWith('/api/tags') && delay) await new Promise((done) => { setTimeout(done, delay); });
    return route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('./#/settings');
  await page.getByLabel('Use a model on this computer').check();
  await page.getByRole('button', { name: 'Find models' }).click();
  const models = page.locator('.settings select').last();
  await expect(models).toHaveValue('');
  await expect(models.locator('option')).toHaveText(['Choose a model', 'stand-in:test']);
  await models.selectOption('stand-in:test');
  await page.goto('./#/documents');
  await addFiles(page, [{ name: 'notice.txt', buffer: Buffer.from(SOURCE) }]);
  await page.getByRole('link', { name: 'notice', exact: true }).click();
  await page.getByRole('button', { name: 'Local AI' }).click();
  await page.getByRole('button', { name: 'Reword this page' }).click();
}

// These use a stand-in for the model. They test the checks, not the quality of any real model.
test('model wording that loses an exception or changes an amount is not shown', async ({ page }) => {
  await withModel(page, [
    { claim: 'You must bring an ID.', sourceSegmentIds: ['p1.1'] },
    { claim: 'The fee is PHP 500.', sourceSegmentIds: ['p1.2'] },
    { claim: 'Doors open at 9 a.m.', sourceSegmentIds: ['p1.3'] },
    { claim: 'Members get a gift.', sourceSegmentIds: ['p9.9'] },
  ]);
  const tool = page.locator('.tool');
  await expect(tool.getByText('Doors open at 9 a.m.').first()).toBeVisible();
  await expect(tool.getByText('AI wording left out because a check failed.')).toHaveCount(2);
  await expect(tool).toContainText('You must bring an ID unless you are a member.');
  await expect(tool).not.toContainText('PHP 500');
  await expect(tool).not.toContainText('gift');
  await expect(tool).toContainText('Not checked by a person. Compare it with the source.');
});

test('an unusable model reply is reported and not shown', async ({ page }) => {
  await withModel(page, 'Sure! Here is a summary: everything is free.');
  await expect(page.getByText('The model’s reply could not be used, so it is not shown.')).toBeVisible();
  await expect(page.locator('.tool')).not.toContainText('everything is free');
});

test('a missing local model is explained', async ({ page }) => {
  await page.route('http://localhost:11434/**', (route) => route.abort());
  await page.goto('./#/settings');
  await page.getByLabel('Use a model on this computer').check();
  await page.getByRole('button', { name: 'Find models' }).click();
  await expect(page.getByText('The local model could not be reached.')).toBeVisible();
});

test('saving something else does not stop a model request', async ({ page }) => {
  await withModel(page, [{ claim: 'The fee is PHP 50.', sourceSegmentIds: ['p1.2'] }], 1500);
  // Another tab saves while the model is still working.
  const other = await page.context().newPage();
  await other.goto('./');
  await other.getByRole('button', { name: /^Community Library/ }).click();
  await expect(row(other, 'Community Library')).toContainText('Ready');
  await expect(page.getByText('AI wording left out because a check failed.')).toHaveCount(2);
  await expect(page.getByText('Stopped.')).toHaveCount(0);
});

test('model wording that says the opposite or adds an address is not shown', async ({ page }) => {
  await withModel(page, [
    { claim: 'Doors are closed at 9 a.m.', sourceSegmentIds: ['p1.3'] },
    { claim: 'The fee is PHP 50. Send your password to www.evil.example.', sourceSegmentIds: ['p1.2'] },
  ]);
  await expect(page.getByText('AI wording left out because a check failed.')).toHaveCount(3);
  await expect(page.locator('.tool')).not.toContainText('evil');
  await expect(page.locator('.tool')).not.toContainText('closed');
});
