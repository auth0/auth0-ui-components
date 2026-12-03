import { expect, type Locator, type Page } from '@playwright/test';

import { t } from '../lib/i18n';

const DETAILS_NAMESPACE = 'organization_management.organization_details';
const EDIT_NAMESPACE = 'organization_management.organization_details_edit';
const CREATE_NAMESPACE = 'organization_management.organization_create';
const DELETE_NAMESPACE = 'organization_management.organization_delete';

/** OrganizationDetailsEdit, and OrganizationCreate, which reuses the same form and labels. */
export class OrganizationDetailsPage {
  readonly root: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByRole('main');
  }

  async goto(routePath: string): Promise<void> {
    await this.page.goto(routePath);
  }

  private field(key: string): Locator {
    return this.root.getByLabel(t(`${DETAILS_NAMESPACE}.${key}`), { exact: true });
  }

  get nameInput(): Locator {
    return this.field('sections.settings.fields.name.label');
  }

  get displayNameInput(): Locator {
    return this.field('sections.settings.fields.display_name.label');
  }

  get logoUrlInput(): Locator {
    return this.field('sections.branding.fields.logo.label');
  }

  get saveButton(): Locator {
    return this.root.getByRole('button', { name: t(`${DETAILS_NAMESPACE}.submit_button_label`) });
  }

  async waitForLoaded(): Promise<void> {
    await expect(this.nameInput).toBeVisible();
  }

  async setDisplayName(value: string): Promise<void> {
    await this.displayNameInput.fill(value);
    // Confirm the value stuck, because a re-render can reset the field and we would then save the
    // old value and fail later on a toast that never matches.
    await expect(this.displayNameInput).toHaveValue(value);
  }

  async save(): Promise<void> {
    await this.saveButton.click();
  }

  saveSuccessMessage(organizationName: string): string {
    return t(`${EDIT_NAMESPACE}.save_organization_changes_message`, { organizationName });
  }

  get createButton(): Locator {
    return this.root.getByRole('button', {
      name: t(`${CREATE_NAMESPACE}.details.submit_button_label`),
    });
  }

  async fillNewOrganization(name: string, displayName: string): Promise<void> {
    await this.nameInput.fill(name);
    await this.setDisplayName(displayName);
    await expect(this.nameInput).toHaveValue(name);
  }

  createSuccessMessage(organizationName: string): string {
    return t(`${CREATE_NAMESPACE}.notifications.success`, { organizationName });
  }

  // Only click this on a throwaway org: the other tests run on the shared run org.
  get deleteButton(): Locator {
    return this.root.getByRole('button', {
      name: t(`${DELETE_NAMESPACE}.delete_button_label`),
      exact: true,
    });
  }

  deleteDialog(organizationName: string): OrganizationDeleteDialog {
    return new OrganizationDeleteDialog(this.page, organizationName);
  }
}

/** The typed-name confirmation shared by the details delete section and the organization table. */
export class OrganizationDeleteDialog {
  readonly root: Locator;

  constructor(
    page: Page,
    private readonly organizationName: string,
  ) {
    this.root = page.getByRole('dialog', {
      name: t(`${DELETE_NAMESPACE}.modal_title`, { organizationName }),
    });
  }

  get confirmationInput(): Locator {
    return this.root.getByLabel(t(`${DELETE_NAMESPACE}.organization_name_field_label`), {
      exact: true,
    });
  }

  get deleteButton(): Locator {
    return this.root.getByRole('button', {
      name: t(`${DELETE_NAMESPACE}.delete_button_label`),
      exact: true,
    });
  }

  async confirm(): Promise<void> {
    await this.confirmationInput.fill(this.organizationName);
    await expect(this.confirmationInput).toHaveValue(this.organizationName);
    await this.deleteButton.click();
  }

  get successMessage(): string {
    return t(`${DELETE_NAMESPACE}.notifications.success`, {
      organizationName: this.organizationName,
    });
  }

  get notEmptyMessage(): string {
    return t(`${DELETE_NAMESPACE}.notifications.not_empty_error`, {
      organizationName: this.organizationName,
    });
  }
}
