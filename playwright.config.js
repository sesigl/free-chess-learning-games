import { defineConfig, devices } from '@playwright/test';

/** Set SITE_URL to test the live website instead of `dist/`. Run `npm run build` first for local tests. */
const live = process.env.SITE_URL;
const PORT = 4330;
const launchOptions = {
  ...(process.env.CHROMIUM_PATH && { executablePath: process.env.CHROMIUM_PATH }),
  ...(live && process.env.HTTPS_PROXY && { proxy: { server: process.env.HTTPS_PROXY } }),
};

export default defineConfig({
  testDir: '.',
  testMatch: ['tests/browser/**/*.spec.js', 'games/*/tests/**/*.spec.js'],
  timeout: 45_000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'line',
  use: { baseURL: live ?? `http://localhost:${PORT}`, launchOptions, trace: 'retain-on-failure' },
  webServer: live
    ? undefined
    : { command: `node scripts/serve.mjs ${PORT}`, port: PORT, reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
});
