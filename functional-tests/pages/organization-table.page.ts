import { expect, type Locator, type Page, type Response } from '@playwright/test';

import { t } from '../lib/i18n';
import { openMenuAndClick } from '../lib/menu';

import { OrganizationDeleteDialog } from './organization-details.page';

const TABLE_NAMESPACE = 'organization_management.organization_table';
const SWITCHER_NAMESPACE = 'organization_management.organization_switcher';

const LIST_PATH = '/me/v1/organizations';
const LIST_LOAD_TIMEOUT_MS = 30_000;
// Used when no response told us when the rate-limit window ends.
const FALLBACK_WINDOW_MS = 61_000;

/** The `/organizations` page: the organization table and the switcher above it. */
export class OrganizationTablePage {
  readonly root: Locator;
  private listWindowEndsAt = 0;

  constructor(private readonly page: Page) {
    this.root = page.getByRole('main');
    page.on('response', (response) => this.recordListRateLimit(response));
  }

  async goto(routePath: string): Promise<void> {
    await this.page.goto(routePath);
  }

  row(organizationId: string): Locator {
    return this.root.getByRole('row').filter({ hasText: organizationId });
  }

  get createButton(): Locator {
    return this.root.getByRole('button', {
      name: t(`${TABLE_NAMESPACE}.header.create_button_text`),
    });
  }

  private get listError(): Locator {
    return this.root.getByText(t(`${TABLE_NAMESPACE}.table.error_message`));
  }

  private get retryButton(): Locator {
    return this.root.getByRole('button', { name: t(`${TABLE_NAMESPACE}.table.retry_button_text`) });
  }

  private get refreshButton(): Locator {
    return this.root.getByRole('button', { name: t('common.refresh') });
  }

  private recordListRateLimit(response: Response): void {
    if (new URL(response.url()).pathname !== LIST_PATH) return;
    const reset = Number(response.headers()['x-ratelimit-reset']);
    if (Number.isFinite(reset) && reset > 0) this.listWindowEndsAt = reset * 1000;
  }

  private async listState(organizationIds: string[]): Promise<'listed' | 'failed' | 'missing'> {
    const deadline = Date.now() + LIST_LOAD_TIMEOUT_MS;
    while (Date.now() < deadline) {
      if (await this.listError.isVisible()) return 'failed';
      const visible = await Promise.all(organizationIds.map((id) => this.row(id).isVisible()));
      if (visible.every(Boolean)) return 'listed';
      await this.page.waitForTimeout(250);
    }
    return 'missing';
  }

  /**
   * Waits until the table lists every given organization. The My Account list allows one call per
   * user per minute on the FT tenant, so a load can fail on a window an earlier step used up, and a
   * just-created org can be missing from the first load. Then this waits for the window to end and
   * reloads the list once, with the table's own Retry or Refresh.
   */
  async waitForOrganizations(organizationIds: string[]): Promise<void> {
    const state = await this.listState(organizationIds);
    if (state === 'listed') return;

    const windowEndsAt = this.listWindowEndsAt || Date.now() + FALLBACK_WINDOW_MS;
    await this.page.waitForTimeout(Math.max(0, windowEndsAt - Date.now()) + 1_000);
    // The error card stays up until the refetch settles, so wait for the response, not the card.
    const retried = this.page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === LIST_PATH && response.request().method() === 'GET',
    );
    await (state === 'failed' ? this.retryButton : this.refreshButton).click();
    const response = await retried;
    if (!response.ok()) {
      throw new Error(
        `The organization list returned ${response.status()} after the rate-limit window`,
      );
    }
    for (const organizationId of organizationIds) {
      await expect(this.row(organizationId)).toBeVisible();
    }
  }

  // Menus are labelled with the display name, falling back to the name.
  private actionsButton(organizationId: string, label: string): Locator {
    return this.row(organizationId).getByRole('button', {
      name: t(`${TABLE_NAMESPACE}.table.actions.menu_label`, { organizationName: label }),
    });
  }

  async clickDelete(organizationId: string, label: string): Promise<void> {
    await openMenuAndClick(
      this.page,
      this.actionsButton(organizationId, label),
      this.page.getByRole('menuitem', {
        name: t(`${TABLE_NAMESPACE}.table.actions.delete_button_text`),
      }),
    );
  }

  deleteDialog(organizationName: string): OrganizationDeleteDialog {
    return new OrganizationDeleteDialog(this.page, organizationName);
  }

  switcherTrigger(currentLabel: string): Locator {
    return this.root.getByRole('button', {
      name: t(`${SWITCHER_NAMESPACE}.trigger_label`, { organizationName: currentLabel }),
    });
  }

  async switchTo(currentLabel: string, targetLabel: string): Promise<void> {
    await openMenuAndClick(
      this.page,
      this.switcherTrigger(currentLabel),
      // The menu takes its name from the trigger, so its own label can't scope this.
      this.page.getByRole('menu').getByRole('menuitem', { name: targetLabel, exact: true }),
    );
  }
}
