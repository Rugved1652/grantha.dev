import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:3141';
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  workers: 3,
  use: { baseURL, trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 -p 3141',
    // Never exercise a developer's configured production inbox during a test.
    env: { GRANTHA_DATABASE_URL: process.env.GRANTHA_TEST_DATABASE_URL || '' },
    url: baseURL,
    reuseExistingServer: false,
  },
});
