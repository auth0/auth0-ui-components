import { mergeTests, type Page } from '@playwright/test';

import { reactSpaNpmApp } from '../apps/react-spa-npm.app';
import { expect, test as domainTest } from '../fixtures/domain.fixture';
import { test as providerTest } from '../fixtures/sso-provider.fixture';
import { t } from '../lib/i18n';
import {
  connectionExists,
  deleteSsoProvider,
  findSsoConnectionIdByProviderName,
  getConnection,
  getConnectionDomainAliases,
  getOrgConnection,
  listOrgConnections,
  updateOrgConnection,
} from '../lib/management-api';
import { POLL_TIMEOUT_MS, pollRead } from '../lib/poll';
import { requireRunState } from '../lib/run-state';
import { watchToasts } from '../lib/toast';
import { DomainManagementPage } from '../pages/domain-management.page';
import { SsoProviderCreatePage } from '../pages/sso-provider-create.page';
import { SsoProviderEditPage } from '../pages/sso-provider-edit.page';
import { SsoProviderTablePage } from '../pages/sso-provider-table.page';

const test = mergeTests(domainTest, providerTest);
const org = requireRunState();
const createRoute = reactSpaNpmApp.routes.ssoProviderCreate;

function uniqueProviderName(label: string): string {
  return `e2e-${label}-${Date.now()}`;
}

async function seedProvider(page: Page, name: string, displayName: string): Promise<string> {
  const create = new SsoProviderCreatePage(page);
  await create.goto(createRoute);
  await create.createOidcProvider({ name, displayName });
  return findSsoConnectionIdByProviderName(name);
}

test.describe('Edit provider configuration', () => {
  const seededConnectionIds: string[] = [];

  test.afterAll(async () => {
    await Promise.all(
      seededConnectionIds.map((id) => deleteSsoProvider(id).catch(() => undefined)),
    );
  });

  test('saves an edited display name', async ({ page }) => {
    const name = uniqueProviderName('editcfg');
    const originalDisplayName = 'FT Edit Config Provider';
    const updatedDisplayName = 'FT Edit Config Provider Updated';

    const connectionId = await seedProvider(page, name, originalDisplayName);
    seededConnectionIds.push(connectionId);

    const ssoProviderEdit = new SsoProviderEditPage(page);
    await ssoProviderEdit.goto(reactSpaNpmApp.routes.ssoProviderEdit(connectionId));

    await ssoProviderEdit.displayNameInput.fill(updatedDisplayName);
    await ssoProviderEdit.clientSecretInput.fill('ft-test-client-secret');

    const toasts = await watchToasts(page);
    await ssoProviderEdit.saveButton.click();

    // Toast reads from pre-mutation cache — shows old name when display name itself changed.
    await toasts.expectSuccess(
      t('idp_management.notifications.update_success', { providerName: originalDisplayName }),
    );

    await expect
      .poll(
        pollRead(async () => (await getConnection(connectionId)).display_name, undefined),
        { timeout: POLL_TIMEOUT_MS },
      )
      .toBe(updatedDisplayName);
  });

  test('saves an edited client ID into the connection options', async ({ page }) => {
    const name = uniqueProviderName('editclientid');
    const displayName = 'FT Edit Client ID Provider';
    const updatedClientId = `ft-client-${Date.now()}`;

    const connectionId = await seedProvider(page, name, displayName);
    seededConnectionIds.push(connectionId);

    const ssoProviderEdit = new SsoProviderEditPage(page);
    await ssoProviderEdit.goto(reactSpaNpmApp.routes.ssoProviderEdit(connectionId));

    await expect(ssoProviderEdit.clientIdInput).toHaveValue('ft-test-client-id');
    await ssoProviderEdit.clientIdInput.fill(updatedClientId);
    await ssoProviderEdit.clientSecretInput.fill('ft-test-client-secret');
    await expect(ssoProviderEdit.clientIdInput).toHaveValue(updatedClientId);

    const toasts = await watchToasts(page);
    await ssoProviderEdit.saveButton.click();
    await toasts.expectSuccess(
      t('idp_management.notifications.update_success', { providerName: displayName }),
    );

    await expect
      .poll(
        pollRead(async () => {
          const connection = await getConnection(connectionId);
          return {
            clientId: connection.options?.client_id,
            displayName: connection.display_name,
          };
        }, undefined),
        { timeout: POLL_TIMEOUT_MS },
      )
      .toEqual({ clientId: updatedClientId, displayName });
  });
});

test.describe('Delete provider', () => {
  test('permanently removes the connection from the tenant', async ({ page }) => {
    const name = uniqueProviderName('editdelete');
    const displayName = 'FT Edit Delete Provider';

    const connectionId = await seedProvider(page, name, displayName);

    const ssoProviderEdit = new SsoProviderEditPage(page);
    await ssoProviderEdit.goto(reactSpaNpmApp.routes.ssoProviderEdit(connectionId));

    await ssoProviderEdit.openDeleteModal(name);
    const deleteToasts = await watchToasts(page);
    await ssoProviderEdit.confirmDelete(name);
    await deleteToasts.expectSuccess(
      t('idp_management.notifications.delete_success', { providerName: displayName }),
    );

    await expect(page).toHaveURL(new RegExp(`${reactSpaNpmApp.routes.ssoProviders}$`));
    await expect(new SsoProviderTablePage(page).addProviderButton).toBeVisible();
    await expect
      .poll(
        pollRead(() => connectionExists(connectionId), true),
        { timeout: POLL_TIMEOUT_MS },
      )
      .toBe(false);
  });
});

test.describe('Remove provider from organization', () => {
  const seededConnectionIds: string[] = [];

  test.afterAll(async () => {
    await Promise.all(
      seededConnectionIds.map((id) => deleteSsoProvider(id).catch(() => undefined)),
    );
  });

  test('detaches the connection from the org without deleting it', async ({ page }) => {
    const name = uniqueProviderName('editremove');
    const displayName = 'FT Edit Remove Provider';

    const connectionId = await seedProvider(page, name, displayName);
    seededConnectionIds.push(connectionId);

    const ssoProviderEdit = new SsoProviderEditPage(page);
    await ssoProviderEdit.goto(reactSpaNpmApp.routes.ssoProviderEdit(connectionId));

    await expect
      .poll(
        pollRead(async () => {
          const attached = await listOrgConnections(org.orgId);
          return attached.some((c) => c.connection_id === connectionId);
        }, false),
        { timeout: POLL_TIMEOUT_MS },
      )
      .toBe(true);

    await ssoProviderEdit.openRemoveModal(name);
    const removeToasts = await watchToasts(page);
    await ssoProviderEdit.confirmRemove(name, org.orgName);
    // Match on the provider name only — the org display_name can be mutated by earlier tests in the same run.
    await removeToasts.expectSuccess(
      t('idp_management.notifications.remove_success', {
        providerName: displayName,
        organizationName: '',
      }).trimEnd(),
    );

    await expect(page).toHaveURL(new RegExp(`${reactSpaNpmApp.routes.ssoProviders}$`));
    await expect(new SsoProviderTablePage(page).addProviderButton).toBeVisible();

    const connection = await getConnection(connectionId);
    expect(connection.id).toBe(connectionId);

    await expect
      .poll(
        pollRead(async () => {
          const attached = await listOrgConnections(org.orgId);
          return attached.some((c) => c.connection_id === connectionId);
        }, true),
        { timeout: POLL_TIMEOUT_MS },
      )
      .toBe(false);
  });
});

test.describe('SSO provider Domains tab', () => {
  test('assigns a verified domain from the provider page and removes it', async ({
    page,
    verifiedDomain,
    wizardProvider,
  }) => {
    const domainName = verifiedDomain.domain;
    const providerEdit = new SsoProviderEditPage(page);
    const editRoute = reactSpaNpmApp.routes.ssoProviderEdit(wizardProvider.connectionId);

    await providerEdit.goto(editRoute);
    await providerEdit.domainsTab.click();
    const assignToasts = await watchToasts(page);
    await providerEdit.assignDomain(domainName);
    await assignToasts.expectSuccess(
      t('idp_management.notifications.domain_assign.success', {
        domains: domainName,
        idp: wizardProvider.name,
      }),
    );
    await expect(providerEdit.assignDomainDialog).toBeHidden();
    await expect(providerEdit.providerDomainRow(domainName)).toBeVisible();

    await expect
      .poll(
        pollRead(() => getConnectionDomainAliases(wizardProvider.connectionId), undefined),
        { timeout: POLL_TIMEOUT_MS },
      )
      .toEqual([domainName]);

    const domainManagement = new DomainManagementPage(page);
    await domainManagement.goto(reactSpaNpmApp.routes.domainManagement);
    await domainManagement.clickRowAction(
      domainManagement.domainRow(domainName),
      domainManagement.configureMenuItem,
    );
    await expect(
      domainManagement.removeProviderButton(domainName, wizardProvider.displayName),
    ).toBeVisible();

    await providerEdit.goto(editRoute);
    await providerEdit.domainsTab.click();
    const removeToasts = await watchToasts(page);
    await providerEdit.removeDomainButton(domainName).click();
    await removeToasts.expectSuccess(
      t('idp_management.notifications.domain_delete_provider.success', {
        domain: domainName,
        idp: wizardProvider.name,
      }),
    );
    await expect(providerEdit.providerDomainRow(domainName)).toBeHidden();
    await expect
      .poll(
        pollRead(() => getConnectionDomainAliases(wizardProvider.connectionId), undefined),
        { timeout: POLL_TIMEOUT_MS },
      )
      .toEqual([]);
  });
});

interface LimitedProvider {
  connectionId: string;
  name: string;
  displayName: string;
}

test.describe('Limited access provider', () => {
  const seededConnectionIds: string[] = [];

  test.afterAll(async () => {
    await Promise.all(
      seededConnectionIds.map((id) => deleteSsoProvider(id).catch(() => undefined)),
    );
  });

  // Seeded through the wizard (full access), then downgraded by the tenant admin through Mgmt.
  async function seedLimitedProvider(
    page: Page,
    label: string,
    frontChannel = false,
  ): Promise<LimitedProvider> {
    const stamp = Date.now();
    const name = `e2e-${label}-${stamp}`;
    const displayName = `FT Limited ${label} ${stamp}`;

    const create = new SsoProviderCreatePage(page);
    await create.goto(createRoute);
    await create.createOidcProvider({ name, displayName, frontChannel });
    const connectionId = await findSsoConnectionIdByProviderName(name);
    seededConnectionIds.push(connectionId);

    await updateOrgConnection(org.orgId, connectionId, { organization_access_level: 'limited' });
    await expect
      .poll(
        pollRead(
          async () => (await getOrgConnection(org.orgId, connectionId)).organization_access_level,
          undefined,
        ),
        { timeout: POLL_TIMEOUT_MS },
      )
      .toBe('limited');

    return { connectionId, name, displayName };
  }

  async function openLimitedEditPage(
    page: Page,
    provider: LimitedProvider,
  ): Promise<SsoProviderEditPage> {
    const providerEdit = new SsoProviderEditPage(page);
    await providerEdit.goto(reactSpaNpmApp.routes.ssoProviderEdit(provider.connectionId));
    await expect(providerEdit.limitedAccessAlert).toBeVisible();
    return providerEdit;
  }

  for (const { channel, frontChannel } of [
    { channel: 'front channel', frontChannel: true },
    { channel: 'back channel', frontChannel: false },
  ]) {
    test(`saves "show as button" with only the limited fields (OIDC ${channel})`, async ({
      page,
    }) => {
      // [TODO] UIC-2176 (https://auth0team.atlassian.net/browse/UIC-2176): on back channel the
      // read-only, empty client_secret fails validation, so Save sends nothing.
      test.fixme(!frontChannel, 'UIC-2176: back channel Save sends nothing');
      const provider = await seedLimitedProvider(
        page,
        frontChannel ? 'limfront' : 'limback',
        frontChannel,
      );
      const before = await getConnection(provider.connectionId);
      expect((await getOrgConnection(org.orgId, provider.connectionId)).show_as_button).toBe(false);

      const providerEdit = await openLimitedEditPage(page, provider);
      await providerEdit.showAsButtonCheckbox.check();
      await expect(providerEdit.showAsButtonCheckbox).toBeChecked();

      const saveRequest = page.waitForRequest(
        (request) =>
          request.method() === 'PATCH' &&
          request.url().includes(`/identity-providers/${provider.connectionId}`),
        { timeout: 15_000 },
      );
      const toasts = await watchToasts(page);
      await providerEdit.saveButton.click();
      await saveRequest;
      await toasts.expectSuccess(
        t('idp_management.notifications.update_success', { providerName: provider.displayName }),
      );

      await expect
        .poll(
          pollRead(
            async () => (await getOrgConnection(org.orgId, provider.connectionId)).show_as_button,
            undefined,
          ),
          { timeout: POLL_TIMEOUT_MS },
        )
        .toBe(true);
      const after = await getConnection(provider.connectionId);
      expect(after.display_name).toBe(before.display_name);
      expect(after.options?.client_id).toBe(before.options?.client_id);
    });
  }

  test('enables and disables a limited access provider from the table', async ({ page }) => {
    const provider = await seedLimitedProvider(page, 'limtoggle');
    await openLimitedEditPage(page, provider);

    const table = new SsoProviderTablePage(page);
    const isEnabled = pollRead(
      async () => (await getOrgConnection(org.orgId, provider.connectionId)).is_enabled,
      undefined,
    );

    for (const enabled of [true, false]) {
      await table.goto(reactSpaNpmApp.routes.ssoProviders);
      const enabledSwitch = table.enabledSwitch(provider.name);
      await expect(enabledSwitch).toHaveAttribute('aria-checked', String(!enabled));
      const toasts = await watchToasts(page);
      await enabledSwitch.click();
      await toasts.expectSuccess(
        t('idp_management.notifications.update_success', { providerName: provider.displayName }),
      );
      await expect.poll(isEnabled, { timeout: POLL_TIMEOUT_MS }).toBe(enabled);
    }
  });

  test('removes a limited access provider from the organization without deleting the connection', async ({
    page,
  }) => {
    const provider = await seedLimitedProvider(page, 'limremove');
    const providerEdit = await openLimitedEditPage(page, provider);

    await providerEdit.openRemoveModal(provider.name);
    const toasts = await watchToasts(page);
    await providerEdit.confirmRemove(provider.name, org.orgName);
    // The org display name can be changed by other specs in the run, so match on the provider only.
    await toasts.expectSuccess(
      t('idp_management.notifications.remove_success', {
        providerName: provider.displayName,
        organizationName: '',
      }).trimEnd(),
    );

    await expect
      .poll(
        pollRead(async () => {
          const links = await listOrgConnections(org.orgId);
          return links.some((link) => link.connection_id === provider.connectionId);
        }, true),
        { timeout: POLL_TIMEOUT_MS },
      )
      .toBe(false);
    expect(await connectionExists(provider.connectionId)).toBe(true);
  });
});
