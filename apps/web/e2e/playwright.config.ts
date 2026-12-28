import { defineConfig } from '@playwright/test';

import { api, web } from './origins';

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  forbidOnly: true,
  workers: 2,
  retries: 0,
  reporter: [['list'], ['./required.ts']],
  outputDir: '../coverage/e2e',
  use: {
    baseURL: web,
    viewport: { width: 1280, height: 800 },
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit-shell', testMatch: '**/shell-focus.spec.ts', use: { browserName: 'webkit' } },
  ],
  webServer: [
    {
      command: 'bun ../../api/test-server.ts',
      url: api + '/ready',
      env: { API_PORT: new URL(api).port, WEB_ORIGIN: web },
    },
    {
      command:
        'node --import ./local-fetch.mjs ../node_modules/next/dist/bin/next start --port ' +
        new URL(web).port +
        ' ..',
      url: web + '/en/catalog',
      env: {
        WEB_PORT: new URL(web).port,
        NEXT_PUBLIC_API_URL: api,
        NEXT_TELEMETRY_DISABLED: '1',
      },
    },
  ],
});
