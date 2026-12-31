import { defineConfig, devices } from '@playwright/test';
const port = 4323;
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, timeout: 60_000, reporter: 'list',
  use: { baseURL: `http://localhost:${port}/derndee/`, permissions: ['geolocation'], geolocation: { latitude: 13.7466, longitude: 100.5347 }, timezoneId: 'Asia/Bangkok' },
  projects: [{ name: 'phone', use: { ...devices['Pixel 5'], viewport: { width: 375, height: 760 } }, testIgnore: /speed/ }, { name: 'desktop', use: { viewport: { width: 1440, height: 900 } }, testMatch: /pages|map/ },
    // Runs alone, after everything else, so other tests do not distort the timing.
    { name: 'speed', use: { viewport: { width: 1440, height: 900 } }, testMatch: /speed/, dependencies: ['phone', 'desktop'] }],
  webServer: { command: `node scripts/serve.mjs dist ${port}`, url: `http://localhost:${port}/derndee/en/`, reuseExistingServer: false, timeout: 15_000 },
});
