import { mergeTests } from '@playwright/test';

import { reactSpaNpmApp } from '../apps/react-spa-npm.app';
import { expect, test as domainTest, uniqueDomain } from '../fixtures/domain.fixture';
import { test as providerTest } from '../fixtures/sso-provider.fixture';
import { t } from '../lib/i18n';
import {
  deleteDiscoveryDomain,
  getDiscoveryDomain,
  getDiscoveryDomainByName,
} from '../lib/management-api';
import { POLL_TIMEOUT_MS, pollRead } from '../lib/poll';
import { requireRunState } from '../lib/run-state';
import { watchToasts } from '../lib/toast';
import { DomainManagementPage } from '../pages/domain-management.page';
import { SsoProviderEditPage } from '../pages/sso-provider-edit.page';

const test = mergeTests(domainTest, providerTest);
const org = requireRunState();
const route = reactSpaNpmApp.routes.domainManagement;
const NOTIFICATIONS = 'domain_management.domain_table.notifications';

test.describe('Domain discovery', () => {
  test('toggling "Use for discovery" persists on the domain and shows on the provider tab', async ({
    page,
    verifiedDiscoveryDomain,
    wizardProvider,
  }) => {
    const domainName = verifiedDiscoveryDomain.domain;
    const storedDiscovery = pollRead(
      async () =>
        (await getDiscoveryDomain(org.orgId, verifiedDiscoveryDomain.id))
          .use_for_organization_discovery,
      undefined,
    );
    const domainManagement = new DomainManagementPage(page);

    await domainManagement.goto(route);
    const discoverySwitch = domainManagement.discoverySwitch(domainName);
    await expect(discoverySwitch).toHaveAttribute('aria-checked', 'false');
    const onToasts = await watchToasts(page);
    await discoverySwitch.click();
    await onToasts.expectSuccess(
      t(`${NOTIFICATIONS}.domain_discovery_update.success_on`, { domainName }),
    );
    await expect.poll(storedDiscovery, { timeout: POLL_TIMEOUT_MS }).toBe(true);

    await page.reload();
    await expect(domainManagement.discoverySwitch(domainName)).toHaveAttribute(
      'aria-checked',
      'true',
    );

    const providerEdit = new SsoProviderEditPage(page);
    await providerEdit.goto(reactSpaNpmApp.routes.ssoProviderEdit(wizardProvider.connectionId));
    await providerEdit.domainsTab.click();
    const assignToasts = await watchToasts(page);
    await providerEdit.assignDomain(domainName);
    await assignToasts.expectSuccess(
      t('idp_management.notifications.domain_assign.success', {
        domains: domainName,
        idp: wizardProvider.name,
      }),
    );
    await expect(providerEdit.providerDomainRow(domainName)).toContainText(
      t('idp_management.edit_sso_provider.tabs.domains.content.table.discovery_values.yes'),
    );

    await domainManagement.goto(route);
    const offToasts = await watchToasts(page);
    await domainManagement.discoverySwitch(domainName).click();
    await offToasts.expectSuccess(
      t(`${NOTIFICATIONS}.domain_discovery_update.success_off`, { domainName }),
    );
    await expect.poll(storedDiscovery, { timeout: POLL_TIMEOUT_MS }).toBe(false);
  });

  // Only the unticked case: the server stores discovery on when the field is left out, so a
  // ticked case would pass even if the UI sent nothing.
  test('Add Domain stores the discovery choice (unticked)', async ({ page }) => {
    const domainName = uniqueDomain('discoff');
    const domainManagement = new DomainManagementPage(page);

    try {
      await domainManagement.goto(route);
      await domainManagement.addDomainButton.click();
      await expect(domainManagement.createDomainDialog).toBeVisible();
      await domainManagement.domainUrlInput.fill(domainName);
      // The default is reset once the policy loads, so set the box only after it is enabled.
      const checkbox = domainManagement.createDiscoveryCheckbox;
      await expect(checkbox).toBeEnabled();
      await checkbox.setChecked(false);

      const toasts = await watchToasts(page);
      await domainManagement.createSubmitButton.click();
      await toasts.expectSuccess(t(`${NOTIFICATIONS}.domain_create.success`, { domainName }));
      await expect(domainManagement.verifyDialog(domainName)).toBeVisible();
      await domainManagement.verifyDoneButton.click();

      await expect
        .poll(
          pollRead(async () => {
            const stored = await getDiscoveryDomainByName(org.orgId, domainName);
            return stored && { status: stored.status, use: stored.use_for_organization_discovery };
          }, null),
          { timeout: POLL_TIMEOUT_MS },
        )
        .toEqual({ status: 'pending', use: false });
    } finally {
      const stored = await getDiscoveryDomainByName(org.orgId, domainName).catch(() => null);
      if (stored) await deleteDiscoveryDomain(org.orgId, stored.id).catch(() => undefined);
    }
  });
});
