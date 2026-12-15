import { expect, type Locator, type Page } from '@playwright/test';

import { t } from '../lib/i18n';

const DOMAINS_TAB = 'idp_management.edit_sso_provider.tabs.domains.content';
const PROVISIONING = 'idp_management.edit_sso_provider.tabs.provisioning.content';
const TOKENS = `${PROVISIONING}.details.manage_tokens`;
const PROVISIONING_SETUP = 'idp_management.edit_sso_provider.provisioning_setup';

export class SsoProviderEditPage {
  readonly root: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByRole('main');
  }

  async goto(routePath: string): Promise<void> {
    await this.page.goto(routePath);
  }

  get displayNameInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t('idp_management.create_sso_provider.provider_details.fields.display_name.label'),
    });
  }

  get clientIdInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t('idp_management.create_sso_provider.provider_configure.fields.oidc.client_id.label'),
    });
  }

  // GET never returns client_secret — must be retyped on every save.
  get clientSecretInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t(
        'idp_management.create_sso_provider.provider_configure.fields.oidc.client_secret.label',
      ),
    });
  }

  get showAsButtonCheckbox(): Locator {
    return this.root.getByRole('checkbox', {
      name: t(
        'idp_management.create_sso_provider.provider_configure.fields.common.show_as_button.label',
      ),
    });
  }

  get limitedAccessAlert(): Locator {
    return this.root.getByText(
      t('idp_management.edit_sso_provider.tabs.sso.content.access_alerts.limited'),
    );
  }

  get saveButton(): Locator {
    return this.root.getByRole('button', {
      name: t('idp_management.sso_provider_details.submit_button_label'),
    });
  }

  get spMetadataUrlInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t(
        'idp_management.create_sso_provider.provider_configure.fields.samlp.sp_metadata_url.label',
      ),
    });
  }

  get spIssuerUrnInput(): Locator {
    return this.root.getByRole('textbox', {
      name: t(
        'idp_management.create_sso_provider.provider_configure.fields.samlp.sp_issuer_urn.label',
      ),
    });
  }

  get testProviderButton(): Locator {
    return this.root.getByRole('button', {
      name: t('idp_management.test_sso_provider.test_button_label'),
    });
  }

  get testOverlay(): Locator {
    return this.page.getByRole('dialog', {
      name: t('idp_management.test_sso_provider.overlay.title'),
    });
  }

  get testSuccessResult(): Locator {
    return this.root.getByRole('status').filter({
      has: this.page.getByRole('heading', {
        name: t('idp_management.test_sso_provider.result.success_title'),
      }),
    });
  }

  // Line numbers are aria-hidden but still in textContent, so match substrings only.
  get testResultCode(): Locator {
    return this.testSuccessResult.locator('[data-slot="code-block"]');
  }

  get domainsTab(): Locator {
    return this.root.getByRole('tab', {
      name: t('idp_management.edit_sso_provider.tabs.domains.name'),
    });
  }

  get assignDomainButton(): Locator {
    return this.root.getByRole('button', {
      name: t(`${DOMAINS_TAB}.create_button_text`),
      exact: true,
    });
  }

  get assignDomainDialog(): Locator {
    return this.page.getByRole('dialog', { name: t(`${DOMAINS_TAB}.domain_assign.modal.title`) });
  }

  // The combobox renders its options as buttons inside the dialog.
  async assignDomain(domain: string): Promise<void> {
    await this.assignDomainButton.click();
    const dialog = this.assignDomainDialog;
    await expect(dialog).toBeVisible();
    await dialog.getByLabel(t(`${DOMAINS_TAB}.domain_assign.modal.field.label`)).click();
    await dialog.getByRole('button', { name: domain, exact: true }).click();
    await dialog
      .getByRole('button', {
        name: t(`${DOMAINS_TAB}.domain_assign.modal.actions.assign_button_text`),
        exact: true,
      })
      .click();
  }

  providerDomainRow(domain: string): Locator {
    return this.root.getByRole('row').filter({ hasText: domain });
  }

  removeDomainButton(domain: string): Locator {
    return this.root.getByRole('button', {
      name: t(`${DOMAINS_TAB}.table.actions.remove_domain_aria_label`, { domain }),
    });
  }

  get provisioningTab(): Locator {
    return this.root.getByRole('tab', {
      name: t('idp_management.edit_sso_provider.tabs.provisioning.name'),
    });
  }

  private get provisioningCard(): Locator {
    return this.root
      .locator('[data-slot="card"]')
      .filter({ hasText: t(`${PROVISIONING}.header.description`) });
  }

  // The switch has no accessible name; it is the only one on the provisioning card.
  get provisioningSwitch(): Locator {
    return this.provisioningCard.getByRole('switch');
  }

  async confirmDisableProvisioning(): Promise<void> {
    const dialog = this.page.getByRole('dialog', { name: t(`${PROVISIONING}.delete.modal.title`) });
    await expect(dialog).toBeVisible();
    await dialog
      .getByRole('button', { name: t(`${PROVISIONING}.delete.modal.actions.delete_button_label`) })
      .click();
  }

  get scimEndpointUrlInput(): Locator {
    return this.root.getByLabel(t(`${PROVISIONING}.details.fields.scim_endpoint_url.label`));
  }

  get generateTokenButton(): Locator {
    return this.root.getByRole('button', { name: t(`${TOKENS}.generate_button_label`) });
  }

  get createTokenDialog(): Locator {
    return this.page.getByRole('dialog', { name: t(`${TOKENS}.create_modal.title`) });
  }

  get tokenLifetimeInput(): Locator {
    return this.createTokenDialog.getByLabel(
      t(`${TOKENS}.create_modal.fields.token_lifetime.label`),
    );
  }

  tokenScopeCheckbox(scope: string): Locator {
    return this.createTokenDialog.getByRole('checkbox', { name: scope, exact: true });
  }

  get createTokenNextButton(): Locator {
    return this.createTokenDialog.getByRole('button', {
      name: t(`${TOKENS}.create_modal.next_button_label`),
    });
  }

  get createdTokenInput(): Locator {
    return this.createTokenDialog.locator('#provisioning-token');
  }

  get copyAndCloseButton(): Locator {
    return this.createTokenDialog.getByRole('button', {
      name: t(`${TOKENS}.create_modal.copy_and_close_button_label`),
    });
  }

  async deleteToken(tokenId: string): Promise<void> {
    await this.root
      .getByRole('button', { name: `${t(`${TOKENS}.token_item.delete_button_label`)} ${tokenId}` })
      .click();
    const dialog = this.page.getByRole('dialog', {
      name: t(`${TOKENS}.delete_modal.title`, { tokenId }),
    });
    await expect(dialog).toBeVisible();
    await dialog
      .getByRole('button', { name: t(`${TOKENS}.delete_modal.delete_button_label`) })
      .click();
  }

  get provisioningGuidedSetupButton(): Locator {
    return this.provisioningCard.getByRole('button', {
      name: t(`${PROVISIONING}.header.guided_setup_button_label`),
    });
  }

  get provisioningSetupHeading(): Locator {
    return this.root.getByRole('heading', { name: t(`${PROVISIONING_SETUP}.title`) });
  }

  provisioningSetupBackButton(providerName: string): Locator {
    return this.root.getByRole('button', {
      name: t(`${PROVISIONING_SETUP}.back_button_text`, { providerName }),
    });
  }

  private cardWithTitle(title: string): Locator {
    return this.page.locator('[data-slot="card"]').filter({ hasText: title });
  }

  async openDeleteModal(providerName: string): Promise<void> {
    const card = this.cardWithTitle(
      t('idp_management.delete_sso_provider.title', { providerName }),
    );
    await card
      .getByRole('button', { name: t('idp_management.delete_sso_provider.delete_button_label') })
      .click();
  }

  async confirmDelete(providerName: string): Promise<void> {
    const dialog = this.page.getByRole('dialog', {
      name: t('idp_management.delete_sso_provider.modal.title', { providerName }),
    });
    await expect(dialog).toBeVisible();
    await dialog
      .getByLabel(t('idp_management.delete_sso_provider.modal.content.field.label'))
      .fill(providerName);
    await dialog
      .getByRole('button', {
        name: t('idp_management.delete_sso_provider.modal.actions.delete_button_label'),
      })
      .click();
  }

  async openRemoveModal(providerName: string): Promise<void> {
    const card = this.cardWithTitle(
      t('idp_management.remove_sso_provider.title', { providerName }),
    );
    await card
      .getByRole('button', { name: t('idp_management.remove_sso_provider.remove_button_label') })
      .click();
  }

  async confirmRemove(providerName: string, organizationName: string): Promise<void> {
    const dialog = this.page.getByRole('dialog', {
      name: t('idp_management.remove_sso_provider.modal.title', { providerName, organizationName }),
    });
    // Check the dialog first. Its title includes the organization name, so if that name is missing
    // we fail fast with "dialog not visible" instead of waiting on a field that never shows up.
    await expect(dialog).toBeVisible();
    await dialog
      .getByLabel(t('idp_management.remove_sso_provider.modal.content.field.label'))
      .fill(providerName);
    await dialog
      .getByRole('button', {
        name: t('idp_management.remove_sso_provider.modal.actions.remove_button_text'),
      })
      .click();
  }
}
