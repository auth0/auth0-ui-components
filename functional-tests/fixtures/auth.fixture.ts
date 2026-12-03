import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { test as base, type Browser, type Page } from '@playwright/test';

import { reactSpaNpmApp } from '../apps/react-spa-npm.app';
import { env } from '../env';

/**
 * Refresh tokens rotate on every exchange, so a `storageState` snapshot can capture a token that a
 * still-in-flight exchange burns moments later. We don't fight that timing: setup-org.ts sets a
 * generous rotation leeway, so a just-burned token stays valid long enough for the next sequential
 * test (workers: 1) to use it and heal the session forward.
 */

const dirname = path.dirname(fileURLToPath(import.meta.url));
const authDir = path.resolve(dirname, '../.auth');
const appOrigin = new URL(reactSpaNpmApp.baseURL).origin;

// Part of the state filename, so changing tenant/org/client env invalidates cached sessions
// instead of silently reusing one minted against a different config.
const configFingerprint = crypto
  .createHash('sha1')
  .update(JSON.stringify(reactSpaNpmApp.webServer.env))
  .digest('hex')
  .slice(0, 8);

export async function loginWithPassword(
  page: Page,
  email: string,
  password: string,
): Promise<void> {
  await page.goto(reactSpaNpmApp.baseURL);
  await page.getByRole('button', { name: /sign in/i }).click();

  await page.getByLabel(/email/i).fill(email);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();

  await page.getByRole('textbox', { name: /password/i }).fill(password);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();

  // The SDK strips ?code only after exchanging it; navigating before that aborts the exchange and logs out.
  await page.waitForURL((url) => url.origin === appOrigin && !url.searchParams.has('code'), {
    timeout: 30_000,
  });
}

/**
 * For tests that switch or delete the session's organization. Pass to `test.use()`: each test gets an
 * empty context, and its session is never written back, so the shared one stays on the run org.
 * Then sign in with `signInAsCiUser`.
 */
export const freshSession = {
  storageState: { cookies: [], origins: [] },
  persistSession: false,
};

export function signInAsCiUser(page: Page): Promise<void> {
  return loginWithPassword(page, env.FT_TEST_USER_EMAIL, env.FT_TEST_USER_PASSWORD);
}

const SIGN_IN_HOP_TIMEOUT_MS = 60_000;

/**
 * Waits for a sign-in the app started (switching to an org, or back to the run org) to land on
 * `landingPath`. With a localhost callback, Auth0 asks the user to confirm the app on every sign-in
 * that reuses the session (its check against app impersonation), so this accepts that prompt.
 */
export async function completeOrganizationSignIn(page: Page, landingPath: string): Promise<void> {
  await page.waitForURL((url) => url.host === env.FT_AUTH0_DOMAIN, {
    timeout: SIGN_IN_HOP_TIMEOUT_MS,
  });

  const accept = page.getByRole('button', { name: 'Accept', exact: true });
  const deadline = Date.now() + SIGN_IN_HOP_TIMEOUT_MS;
  for (;;) {
    const url = new URL(page.url());
    if (url.origin === appOrigin && url.pathname === landingPath && !url.searchParams.has('code')) {
      return;
    }
    if (Date.now() > deadline) {
      throw new Error(
        `Sign-in did not return to ${landingPath}; still at ${url.origin}${url.pathname}`,
      );
    }
    if (await accept.isVisible().catch(() => false)) await accept.click();
    await page.waitForTimeout(250);
  }
}

async function loginAndPersist(browser: Browser, stateFile: string): Promise<void> {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await loginWithPassword(page, env.FT_TEST_USER_EMAIL, env.FT_TEST_USER_PASSWORD);
    await page.waitForLoadState('networkidle');

    await context.storageState({ path: stateFile });
  } finally {
    await context.close();
  }
}

interface WorkerFixtures {
  workerStorageState: string;
}

interface TestFixtures {
  persistSession: boolean;
  sessionPersistence: void;
  rateLimitLog: void;
  testGap: void;
}

// Idle time after each test so the tenant's rate-limit bucket refills before the next one.
const TEST_GAP_MS = Number(process.env.FT_TEST_GAP_MS ?? (process.env.CI ? 2_000 : 0));

/**
 * persistSession (option, default true) — set false via test.use({ persistSession: false }) so a
 *   logged-out test's empty session doesn't overwrite the worker's real session file.
 * sessionPersistence (auto) — writes the possibly-rotated session back after each test so the next
 *   sequential test isn't stale.
 */
export const test = base.extend<TestFixtures, WorkerFixtures>({
  persistSession: [true, { option: true }],

  // eslint-disable-next-line react-hooks/rules-of-hooks
  storageState: ({ workerStorageState }, use) => use(workerStorageState),

  sessionPersistence: [
    async ({ context, persistSession: shouldPersist, workerStorageState }, use) => {
      await use();
      if (shouldPersist) {
        await context.storageState({ path: workerStorageState });
      }
    },
    { auto: true },
  ],

  // Browser calls the UI makes aren't paced or retried by mgmt(), so record their 429s and blocked
  // requests, and print them only for a failed attempt.
  rateLimitLog: [
    async ({ context }, use, testInfo) => {
      const counts = new Map<string, number>();
      const record = (kind: string, method: string, rawUrl: string) => {
        const key = `${kind} ${method} ${new URL(rawUrl).pathname.replace(/\/con_\w+/g, '/:id')}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      };

      context.on('response', (response) => {
        if (response.status() === 429) record('429', response.request().method(), response.url());
      });

      // A 429 on a CORS preflight has no CORS headers, so the browser fails the request and the
      // 429 itself never reaches the response event. ERR_ABORTED is the app cancelling a fetch.
      context.on('requestfailed', (request) => {
        if (new URL(request.url()).host !== env.FT_AUTH0_DOMAIN) return;
        if (request.failure()?.errorText === 'net::ERR_ABORTED') return;
        record('blocked', request.method(), request.url());
      });

      await use();

      if (counts.size === 0) return;
      const lines = [...counts].map(([key, count]) => `${key}${count > 1 ? ` x${count}` : ''}`);
      testInfo.annotations.push({ type: 'browser-rate-limits', description: lines.join('\n') });
      if (testInfo.status !== testInfo.expectedStatus) {
        console.warn(`Rate limited or blocked browser requests:\n  ${lines.join('\n  ')}`);
      }
    },
    { auto: true },
  ],

  // Allows the tenant's rate limit to recover between tests. Remove once the dedicated FT tenant has a higher limit.
  testGap: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      await use();
      if (TEST_GAP_MS > 0) await new Promise((resolve) => setTimeout(resolve, TEST_GAP_MS));
    },
    { auto: true },
  ],

  workerStorageState: [
    async ({ browser }, use, workerInfo) => {
      fs.mkdirSync(authDir, { recursive: true });
      const stateFile = path.resolve(
        authDir,
        `${workerInfo.parallelIndex}-${configFingerprint}.json`,
      );

      if (!fs.existsSync(stateFile)) {
        await loginAndPersist(browser, stateFile);
      }
      await use(stateFile);
    },
    { scope: 'worker' },
  ],
});

export { expect } from '@playwright/test';
