import type { Page, Response } from '@playwright/test';

import { reactSpaNpmApp } from '../apps/react-spa-npm.app';
import { env } from '../env';
import { expect, test } from '../fixtures/auth.fixture';
import {
  deleteSsoProvider,
  findSsoConnectionIdByProviderName,
  getConnection,
  listOrgConnections,
} from '../lib/management-api';
import { POLL_TIMEOUT_MS, pollRead } from '../lib/poll';
import { requireRunState } from '../lib/run-state';
import { clearOktaCookies, OktaSignInPage } from '../pages/okta-sign-in.page';
import { SsoProviderCreatePage } from '../pages/sso-provider-create.page';
import { SsoProviderEditPage } from '../pages/sso-provider-edit.page';

const org = requireRunState();
const strategies = ['oidc', 'okta'] as const;

const POPUP_CLOSE_TIMEOUT_MS = 60_000;
// The UI polls every 5s, so the final GET can land a few seconds after the popup closes.
const RESULT_TIMEOUT_MS = 90_000;

function isTestsCall(response: Response, connectionId: string, method: string): boolean {
  const { pathname } = new URL(response.url());
  return (
    response.request().method() === method &&
    pathname.includes(`/identity-providers/${connectionId}/tests`)
  );
}

async function seedOktaBackedProvider(
  page: Page,
  strategy: (typeof strategies)[number],
  name: string,
): Promise<string> {
  const create = new SsoProviderCreatePage(page);
  await create.goto(reactSpaNpmApp.routes.ssoProviderCreate);
  await create.createOktaBackedProvider(strategy, { name, displayName: name });
  return findSsoConnectionIdByProviderName(name);
}

async function waitForSelfClose(popup: Page): Promise<void> {
  if (popup.isClosed()) return;
  try {
    await popup.waitForEvent('close', { timeout: POPUP_CLOSE_TIMEOUT_MS });
  } catch {
    throw new Error(`Test popup did not close itself; stuck at ${popup.url()}`);
  }
}

for (const strategy of strategies) {
  test.describe(`Provider connection test (${strategy})`, () => {
    // Real Okta sign-in in the popup, then up to 60s for the popup to close and 90s for the
    // result poll, which is more than the default allows.
    test.setTimeout(180_000);

    let connectionId: string | undefined;

    test.afterEach(async ({ context }) => {
      await clearOktaCookies(context);
    });

    test.afterAll(async () => {
      if (connectionId) await deleteSsoProvider(connectionId).catch(() => undefined);
    });

    test('runs a real Okta sign-in from the edit page and shows the returned profile, without enabling the provider', async ({
      page,
    }) => {
      const name = `e2e-test-${strategy}-${Date.now()}`;
      connectionId = await seedOktaBackedProvider(page, strategy, name);
      const id = connectionId;

      await expect
        .poll(
          pollRead(async () => {
            const link = (await listOrgConnections(org.orgId)).find((c) => c.connection_id === id);
            return link?.is_enabled;
          }, undefined),
          { timeout: POLL_TIMEOUT_MS },
        )
        .toBe(false);

      const edit = new SsoProviderEditPage(page);
      await edit.goto(reactSpaNpmApp.routes.ssoProviderEdit(id));

      const created = page.waitForResponse((r) => isTestsCall(r, id, 'POST'));
      const finished = page.waitForResponse(
        async (r) =>
          isTestsCall(r, id, 'GET') &&
          r.ok() &&
          (await r.json().catch(() => ({}))).status !== 'in_progress',
        { timeout: RESULT_TIMEOUT_MS },
      );
      const popupOpened = page.waitForEvent('popup');
      for (const pending of [created, finished, popupOpened]) pending.catch(() => undefined);

      await edit.testProviderButton.click();
      await expect(edit.testOverlay).toBeVisible();

      const createdResponse = await created;
      expect(createdResponse.ok(), `POST tests returned ${createdResponse.status()}`).toBe(true);
      // Only compare origin and path: test_url's query carries a session token, and a failed
      // assertion prints the received value.
      const testUrl = new URL((await createdResponse.json()).test_url);
      expect(`${testUrl.origin}${testUrl.pathname}`).toBe(
        `https://${env.FT_AUTH0_DOMAIN}/try-connection`,
      );

      const popup = await popupOpened;
      await popup.waitForURL((url) => url.hostname === env.FT_OKTA_DOMAIN, { timeout: 30_000 });
      await new OktaSignInPage(popup).signIn();
      await waitForSelfClose(popup);

      const finishedBody = await (await finished).json();
      expect(finishedBody.status).toBe('success');
      expect(finishedBody.user.email).toBe(env.FT_OKTA_SSO_USER_EMAIL);

      await expect(edit.testOverlay).toBeHidden();
      await expect(edit.testSuccessResult).toBeVisible();
      await expect(edit.testResultCode).toContainText(env.FT_OKTA_SSO_USER_EMAIL);

      expect(finishedBody.user.connection).toBe((await getConnection(id)).name);

      const link = (await listOrgConnections(org.orgId)).find((c) => c.connection_id === id);
      expect(link?.is_enabled).toBe(false);
    });
  });
}
