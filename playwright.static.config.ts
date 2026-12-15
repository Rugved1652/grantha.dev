import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:3142';
export default defineConfig({
  testDir: './tests/static',
  use: { baseURL },
  webServer: {
    command: 'python3 -m http.server --bind 127.0.0.1 --directory out 3142',
    url: baseURL,
    reuseExistingServer: false,
    stdout: 'ignore',
    stderr: 'ignore',
  },
});
