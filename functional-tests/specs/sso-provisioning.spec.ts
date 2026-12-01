import type { Page } from '@playwright/test';

import { reactSpaNpmApp } from '../apps/react-spa-npm.app';
import { expect, test, type WizardProvider } from '../fixtures/sso-provider.fixture';
import { t } from '../lib/i18n';
import {
  deleteScimToken,
  getScimConfiguration,
  listConnectionProfiles,
  listOrgConnections,
  listScimTokens,
} from '../lib/management-api';
import { POLL_TIMEOUT_MS, pollRead } from '../lib/poll';
import { requireRunState } from '../lib/run-state';
import { scimBaseUrl, scimStatus } from '../lib/scim';
import { watchToasts } from '../lib/toast';
import { SsoProviderEditPage } from '../pages/sso-provider-edit.page';
import { SsoProviderTablePage } from '../pages/sso-provider-table.page';

const org = requireRunState();
const TOKEN_LIFETIME_SECONDS = 86_400;
const DROPPED_SCOPE = 'post:users';

// Provisioning can only be turned on for an enabled provider.
async function enableProvider(page: Page, provider: WizardProvider): Promise<void> {
  const table = new SsoProviderTablePage(page);
  await table.goto(reactSpaNpmApp.routes.ssoProviders);
  const enabledSwitch = table.enabledSwitch(provider.name);
  const toasts = await watchToasts(page);
  await enabledSwitch.click();
  await toasts.expectSuccess(
    t('idp_management.notifications.update_success', { providerName: provider.displayName }),
  );
  await expect
    .poll(
      pollRead(async () => {
        const links = await listOrgConnections(org.orgId);
        return links.find((link) => link.connection_id === provider.connectionId)?.is_enabled;
      }, undefined),
      { timeout: POLL_TIMEOUT_MS },
    )
    .toBe(true);
}

function hasScimConfiguration(connectionId: string): () => Promise<boolean | undefined> {
  return pollRead(async () => (await getScimConfiguration(connectionId)) !== null, undefined);
}

async function deleteLeftoverTokens(connectionId: string): Promise<void> {
  const tokens = await listScimTokens(connectionId).catch(() => []);
  // Best effort: an error thrown from `finally` would replace the test's real failure.
  await Promise.all(
    tokens.map((token) => deleteScimToken(connectionId, token.token_id).catch(() => undefined)),
  );
}

test.describe('SCIM tokens', () => {
  test.beforeAll(async () => {
    const profiles = await listConnectionProfiles();
    const limits = profiles.find(
      (profile) => profile.provisioning?.scim?.tokens?.max_allowed_expiry,
    )?.provisioning?.scim?.tokens;
    if (!limits?.scopes?.includes(DROPPED_SCOPE) || !limits.max_allowed_expiry) {
      throw new Error(
        'No connection profile with SCIM token limits (scopes incl. post:users, a max expiry). Re-run bootstrap.',
      );
    }
  });

  test('mints a token with chosen scopes that SCIM honors, and revoking it locks it out', async ({
    page,
    wizardProvider,
  }) => {
    test.setTimeout(180_000);
    const { connectionId } = wizardProvider;
    const providerEdit = new SsoProviderEditPage(page);

    try {
      await enableProvider(page, wizardProvider);
      await providerEdit.goto(reactSpaNpmApp.routes.ssoProviderEdit(connectionId));
      await providerEdit.provisioningTab.click();

      await expect(providerEdit.provisioningSwitch).toBeEnabled();
      await providerEdit.provisioningSwitch.click();
      await expect
        .poll(hasScimConfiguration(connectionId), { timeout: POLL_TIMEOUT_MS })
        .toBe(true);
      await expect(providerEdit.scimEndpointUrlInput).toHaveValue(
        new RegExp(`^${scimBaseUrl(connectionId).replace(/[.]/g, '\\.')}/?$`),
      );

      await providerEdit.generateTokenButton.click();
      await expect(providerEdit.createTokenDialog).toBeVisible();
      await providerEdit.tokenLifetimeInput.fill(String(TOKEN_LIFETIME_SECONDS));
      await providerEdit.tokenScopeCheckbox(DROPPED_SCOPE).uncheck();
      await expect(providerEdit.tokenLifetimeInput).toHaveValue(String(TOKEN_LIFETIME_SECONDS));

      const createToasts = await watchToasts(page);
      await providerEdit.createTokenNextButton.click();
      await createToasts.expectSuccess(t('idp_management.notifications.scim_token_create_success'));
      const scimToken = await providerEdit.createdTokenInput.inputValue();
      expect(scimToken.length, 'the token dialog shows a token').toBeGreaterThan(0);
      await providerEdit.copyAndCloseButton.click();
      await expect(providerEdit.createTokenDialog).toBeHidden();

      await expect
        .poll(
          pollRead(async () => (await listScimTokens(connectionId)).length, -1),
          {
            timeout: POLL_TIMEOUT_MS,
          },
        )
        .toBe(1);
      const [minted] = await listScimTokens(connectionId);
      expect([...(minted.scopes ?? [])].sort()).toEqual([
        'delete:users',
        'get:users',
        'patch:users',
        'put:users',
      ]);
      const lifetimeSeconds =
        (Date.parse(minted.valid_until ?? '') - Date.parse(minted.created_at ?? '')) / 1000;
      expect(Math.abs(lifetimeSeconds - TOKEN_LIFETIME_SECONDS)).toBeLessThan(120);

      await expect
        .poll(
          pollRead(() => scimStatus(connectionId, scimToken, 'GET', '/Users'), 0),
          {
            timeout: POLL_TIMEOUT_MS,
          },
        )
        .toBe(200);
      expect(
        await scimStatus(connectionId, scimToken, 'POST', '/Users', {
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
          userName: `ft-scim-${Date.now()}@example.com`,
        }),
        'a token without post:users cannot create users',
      ).toBe(403);

      const deleteToasts = await watchToasts(page);
      await providerEdit.deleteToken(minted.token_id);
      await deleteToasts.expectSuccess(t('idp_management.notifications.scim_token_delete_success'));
      await expect
        .poll(
          pollRead(async () => (await listScimTokens(connectionId)).length, -1),
          {
            timeout: POLL_TIMEOUT_MS,
          },
        )
        .toBe(0);

      await expect
        .poll(
          pollRead(() => scimStatus(connectionId, scimToken, 'GET', '/Users'), 0),
          {
            timeout: POLL_TIMEOUT_MS,
          },
        )
        .toBe(401);

      const disableToasts = await watchToasts(page);
      await providerEdit.provisioningSwitch.click();
      await providerEdit.confirmDisableProvisioning();
      // SCIM disable reuses the generic update toast; provisioning_disabled_success is Google-only.
      await disableToasts.expectSuccess(
        t('idp_management.notifications.update_success', {
          providerName: wizardProvider.displayName,
        }),
      );
      await expect
        .poll(hasScimConfiguration(connectionId), { timeout: POLL_TIMEOUT_MS })
        .toBe(false);
    } finally {
      await deleteLeftoverTokens(connectionId);
    }
  });
});

test.describe('Guided provisioning setup', () => {
  test('starting guided setup with provisioning off turns provisioning on', async ({
    page,
    wizardProvider,
  }) => {
    test.setTimeout(120_000);
    const { connectionId } = wizardProvider;
    const providerEdit = new SsoProviderEditPage(page);

    await enableProvider(page, wizardProvider);
    await providerEdit.goto(reactSpaNpmApp.routes.ssoProviderEdit(connectionId));
    await providerEdit.provisioningTab.click();
    await expect(providerEdit.provisioningSwitch).toHaveAttribute('aria-checked', 'false');
    expect(await getScimConfiguration(connectionId)).toBeNull();

    await providerEdit.provisioningGuidedSetupButton.click();
    await expect(providerEdit.provisioningSetupHeading).toBeVisible();
    await expect.poll(hasScimConfiguration(connectionId), { timeout: POLL_TIMEOUT_MS }).toBe(true);

    await providerEdit.provisioningSetupBackButton(wizardProvider.displayName).click();
    await expect(providerEdit.provisioningSwitch).toHaveAttribute('aria-checked', 'true');
  });
});
