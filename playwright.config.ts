import { defineConfig, devices } from '@playwright/test';
const port = 4323;
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, timeout: 60_000, reporter: 'list',
  use: { baseURL: `http://localhost:${port}/derndee/`, permissions: ['geolocation'], geolocation: { latitude: 13.7466, longitude: 100.5347 }, timezoneId: 'Asia/Bangkok' },
  projects: [{ name: 'phone', use: { ...devices['Pixel 5'], viewport: { width: 375, height: 760 } }, testIgnore: /speed|live/ }, { name: 'desktop', use: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36', viewport: { width: 1440, height: 900 } }, testMatch: /pages|map|states|walk/ },
    { name: 'live', use: { ...devices['Pixel 5'], baseURL: 'http://localhost:4324/derndee/' }, testMatch: /live/ },
    // Runs alone, after everything else, so other tests do not distort the timing.
    { name: 'speed', use: { viewport: { width: 1440, height: 900 } }, testMatch: /speed/, dependencies: ['phone', 'desktop', 'live'] }],
  webServer: [['dist', port], ['dist-live', 4324]].map(([dir, p]) => ({ command: `node scripts/serve.mjs ${dir} ${p}`, url: `http://localhost:${p}/derndee/en/`, reuseExistingServer: false, timeout: 15_000 })),
});
