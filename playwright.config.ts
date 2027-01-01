import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: Boolean(process.env.CI),
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:4317/', trace: 'retain-on-failure', serviceWorkers: 'block' },
  webServer: { command: 'npm run preview', url: 'http://localhost:4317/', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] }, testMatch: /(reading|access|writing|aaa|flow|own-colors)\.spec/ },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testMatch: /(reading|files|writing|own-colors)\.spec/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testMatch: /(reading|files|writing|own-colors)\.spec/ },
  ],
});
