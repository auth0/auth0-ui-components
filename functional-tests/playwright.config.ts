import './env';

import { defineConfig } from '@playwright/test';

import { reactSpaNpmApp } from './apps/react-spa-npm.app';

export default defineConfig({
  testDir: './specs',
  // All tests share one live tenant/org, one login, and a rate-limited API. fullyParallel: false
  // serializes within a file but still runs spec files in parallel — workers: 1 prevents that,
  // avoiding display_name races, 429s, and refresh-token conflicts across files.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  // On CI, end a broken or slow run (the whole run, not one test) after 25 min or 5 tests that
  // failed every retry, so it fails with a report instead of being killed by the job timeout.
  ...(process.env.CI ? { globalTimeout: 25 * 60_000, maxFailures: 5 } : {}),
  reporter: [['list'], ['html', { open: 'never' }]],
  // CI runners are slower and shared, so tests get double the local time.
  timeout: process.env.CI ? 120_000 : 60_000,
  expect: {
    // Covers backend-data assertions (rows, toggles) which lag on CI like mgmt polls — matches the 30s toast/poll/create budgets.
    timeout: 30_000,
  },
  use: {
    trace: process.env.CI ? 'off' : 'retain-on-failure',
    video: 'retain-on-failure',
    permissions: ['clipboard-read', 'clipboard-write'],
    headless: process.env.CI ? true : process.env.HEADLESS === 'true',
    ...(process.env.FULLSCREEN ? { viewport: null } : {}),
    launchOptions: {
      slowMo: Number(process.env.SLOWMO ?? 0),
      args: process.env.FULLSCREEN ? ['--window-position=0,0', '--window-size=1920,1080'] : [],
    },
  },
  projects: [
    {
      name: reactSpaNpmApp.name,
      use: { baseURL: reactSpaNpmApp.baseURL },
    },
  ],
  webServer: [
    {
      command: reactSpaNpmApp.webServer.command,
      cwd: reactSpaNpmApp.webServer.cwd,
      url: reactSpaNpmApp.baseURL,
      env: reactSpaNpmApp.webServer.env,
      reuseExistingServer: !process.env.CI,
      // CI builds the app before serving it, so it needs more than dev server's start-up time.
      timeout: process.env.CI ? 240_000 : 60_000,
    },
  ],
});
