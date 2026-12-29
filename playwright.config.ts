import { defineConfig, devices } from '@playwright/test';

// Matches the base path in vite.config.ts, so CI tests the app at its real address.
const repository = process.env.GITHUB_REPOSITORY?.split('/')[1];
const port = 4317;
const url = `http://localhost:${port}/${repository ? `${repository}/` : ''}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 45_000,
  use: { baseURL: url, trace: 'off', locale: 'en-GB', timezoneId: 'Europe/London' },
  projects: [
    { name: 'phone', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: { command: `npx vite preview --port ${port} --strictPort`, url, reuseExistingServer: false },
});
