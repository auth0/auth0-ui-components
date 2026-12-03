import crypto from 'node:crypto';

import type { Page } from '@playwright/test';

import { reactSpaNpmApp } from '../apps/react-spa-npm.app';
import { env } from '../env';
import { completeOrganizationSignIn, freshSession, signInAsCiUser } from '../fixtures/auth.fixture';
import { expect, test } from '../fixtures/organization.fixture';
import { testUnauthenticatedRedirect } from '../fixtures/unauthenticated';
import {
  addMembers,
  createUser,
  deleteOrganizationIfExists,
  deleteUser,
  findConnectionIdByName,
  findOrganizationByName,
  findRoleIdByName,
  findUserIdByEmail,
  getOrganization,
  listOrgConnections,
  listOrgMemberRoles,
  listOrgMembers,
  organizationExists,
  removeMember,
  waitForOrgMember,
  waitForPropagation,
} from '../lib/management-api';
import { generateOrgName } from '../lib/org-name';
import { requireRunState } from '../lib/run-state';
import { watchToasts } from '../lib/toast';
import { OrganizationDetailsPage } from '../pages/organization-details.page';
import { OrganizationTablePage } from '../pages/organization-table.page';

const runOrg = requireRunState();
const routes = reactSpaNpmApp.routes;
const route = routes.organizationManagement;
const connectionName = process.env.FT_CONNECTION_NAME || 'Universal-Components-Demo';
const adminRoleName = process.env.FT_ADMIN_ROLE_NAME || 'admin';
// The FT tenant allows about one create per user per minute.
const CREATE_WINDOW_MS = 61_000;

function uniqueDisplayName(): string {
  return `FT Updated ${Date.now()}`;
}

function uniqueEmail(label: string): string {
  return `ft-${label}-${Date.now()}@example.com`;
}

// Collects /my-org/ 401s and 404s from now on, to check nothing uses a deleted org's token.
function watchMyOrgFailures(page: Page): string[] {
  const failures: string[] = [];
  page.on('response', (response) => {
    const { pathname } = new URL(response.url());
    if (pathname.startsWith('/my-org') && [401, 404].includes(response.status())) {
      failures.push(`${response.status()} ${response.request().method()} ${pathname}`);
    }
  });
  return failures;
}

// The switcher names the run org by its display name, which the details tests edit.
async function runOrgLabel(): Promise<string> {
  const live = await getOrganization(runOrg.orgId);
  return live.display_name || live.name;
}

testUnauthenticatedRedirect(route, (page) => new OrganizationDetailsPage(page).nameInput);

test.describe('OrganizationDetailsEdit', () => {
  test('loads the organization details into the form', async ({ page }) => {
    const orgDetails = new OrganizationDetailsPage(page);

    // display_name and logo are editable: read them live so this spec isn't order-dependent.
    const live = await getOrganization(runOrg.orgId);

    await orgDetails.goto(route);

    await orgDetails.waitForLoaded();
    await expect(orgDetails.nameInput).toHaveValue(runOrg.orgName);
    await expect(orgDetails.displayNameInput).toHaveValue(live.display_name ?? '');
    await expect(orgDetails.logoUrlInput).toHaveValue(live.branding?.logo_url ?? '');
  });

  test('saves an edited display name', async ({ page }) => {
    const orgDetails = new OrganizationDetailsPage(page);
    const newDisplayName = uniqueDisplayName();

    await orgDetails.goto(route);
    await orgDetails.waitForLoaded();

    await orgDetails.setDisplayName(newDisplayName);

    const toasts = await watchToasts(page);
    await orgDetails.save();
    await toasts.expectSuccess(orgDetails.saveSuccessMessage(newDisplayName));

    await page.reload();

    await expect(orgDetails.displayNameInput).toHaveValue(newDisplayName);
  });
});

/**
 * The backend applies the tenant's default template: the creator becomes a member with the
 * template's admin role, and the connection they signed in with is enabled on the new org.
 */
test.describe('Create organization', () => {
  // A My Account token exchange replaces the cached ID token with one that has no My Org
  // permissions, which would leave later specs on the shared session with every action disabled.
  test.use(freshSession);

  // Recorded before submit, so a retry that created the org but then failed still cleans it up.
  const createdNames: string[] = [];

  test.afterEach(async () => {
    for (const name of createdNames.splice(0)) {
      const organization = await findOrganizationByName(name);
      if (organization) await deleteOrganizationIfExists(organization.id);
    }
  });

  test('creates an org, makes the creator an admin member, enables the demo connection, and lists it', async ({
    page,
  }, testInfo) => {
    // The tenant allows one org create and one org-list call per user per minute, so a retry may
    // wait 60s for each. Nothing hangs; a normal run takes about 15s.
    test.setTimeout(240_000);
    if (testInfo.retry > 0) await page.waitForTimeout(CREATE_WINDOW_MS);

    const [userId, adminRoleId, connectionId] = await Promise.all([
      findUserIdByEmail(env.FT_TEST_USER_EMAIL),
      findRoleIdByName(adminRoleName),
      findConnectionIdByName(connectionName),
    ]);
    if (!userId) throw new Error(`No user found with email ${env.FT_TEST_USER_EMAIL}`);

    const name = generateOrgName();
    const displayName = `FT Created ${name}`;
    createdNames.push(name);

    const create = new OrganizationDetailsPage(page);
    const organizations = new OrganizationTablePage(page);
    await signInAsCiUser(page);
    await create.goto(routes.organizationCreate);
    await create.fillNewOrganization(name, displayName);

    const created = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/me/v1/organizations' &&
        response.request().method() === 'POST',
    );
    const toasts = await watchToasts(page);
    await create.createButton.click();
    const response = await created;
    const headers = response.headers();
    testInfo.annotations.push({
      type: 'create rate limit',
      description: `status ${response.status()}, limit ${headers['x-ratelimit-limit']}, remaining ${headers['x-ratelimit-remaining']}, reset in ${Number(headers['x-ratelimit-reset']) - Math.floor(Date.now() / 1000)}s`,
    });
    await toasts.expectSuccess(create.createSuccessMessage(displayName));

    const organization = await waitForPropagation(
      `organization ${name} to exist`,
      () => findOrganizationByName(name),
      (found) => found !== undefined,
    );
    if (!organization) throw new Error(`Organization ${name} not found`);
    expect(organization.display_name).toBe(displayName);

    await waitForPropagation(
      `${userId} to be a member of ${name}`,
      () => listOrgMembers(organization.id),
      (members) => members.some((member) => member.user_id === userId),
    );
    expect((await listOrgMemberRoles(organization.id, userId)).map((role) => role.id)).toContain(
      adminRoleId,
    );
    const links = await listOrgConnections(organization.id);
    expect(links.find((link) => link.connection_id === connectionId)?.is_enabled).toBe(true);

    await expect(page).toHaveURL((url) => url.pathname === routes.organizations);
    await organizations.waitForOrganizations([organization.id]);
  });
});

/**
 * The delete API acts on the session's org, so both tests switch the session to a throwaway org B,
 * delete it, and sign back in to the run org. The example app does the switching (logout, then
 * loginWithRedirect to the org); these tests check that the whole round trip works for real.
 */
test.describe('Delete organization', () => {
  test.use(freshSession);

  test('deletes another org from the table, then signs back in to the original org', async ({
    page,
    secondOrg,
  }) => {
    // The tenant allows one org-list call per user per minute, so the table may wait 60s, plus two
    // org-switch sign-ins (to B and back). Nothing hangs; a normal run takes 40 to 65s.
    test.setTimeout(300_000);
    const organizations = new OrganizationTablePage(page);

    await signInAsCiUser(page);
    await organizations.goto(routes.organizations);
    await organizations.waitForOrganizations([runOrg.orgId, secondOrg.id]);

    await organizations.clickDelete(secondOrg.id, secondOrg.displayName);
    await completeOrganizationSignIn(page, routes.organizations);

    const dialog = organizations.deleteDialog(secondOrg.name);
    await expect(dialog.root).toBeVisible();
    const toasts = await watchToasts(page);
    await dialog.confirm();
    await toasts.expectSuccess(dialog.successMessage);
    const failures = watchMyOrgFailures(page);

    await completeOrganizationSignIn(page, routes.organizations);
    await expect.poll(() => organizationExists(secondOrg.id)).toBe(false);
    expect(await organizationExists(runOrg.orgId)).toBe(true);

    const details = new OrganizationDetailsPage(page);
    await details.goto(route);
    await details.waitForLoaded();
    await expect(details.nameInput).toHaveValue(runOrg.orgName);
    expect(failures).toEqual([]);
  });

  test('refuses to delete an org that has other members, then deletes it from details once it is empty', async ({
    page,
    secondOrg,
  }) => {
    // The tenant allows one org-list call per user per minute, so the table may wait 60s, plus two
    // org-switch sign-ins (to B and back). Nothing hangs; a normal run takes 40 to 65s.
    test.setTimeout(300_000);
    const member = await createUser({
      email: uniqueEmail('delete-member'),
      password: `Ft!${crypto.randomUUID()}A1`,
      name: 'FT Delete Member',
      connectionName,
    });

    try {
      await addMembers(secondOrg.id, [member.user_id]);
      await waitForOrgMember(secondOrg.id, member.user_id);

      const organizations = new OrganizationTablePage(page);
      await signInAsCiUser(page);
      await organizations.goto(routes.organizations);
      await organizations.waitForOrganizations([runOrg.orgId, secondOrg.id]);
      await organizations.switchTo(await runOrgLabel(), secondOrg.displayName);
      await completeOrganizationSignIn(page, routes.organizations);

      const details = new OrganizationDetailsPage(page);
      await details.goto(route);
      await details.waitForLoaded();
      await expect(details.nameInput).toHaveValue(secondOrg.name);

      await details.deleteButton.click();
      const dialog = details.deleteDialog(secondOrg.name);
      const refusal = await watchToasts(page);
      await dialog.confirm();
      await refusal.expectError(dialog.notEmptyMessage);
      // The UI shows this message for any 403, so the delete that works below is what proves the rule.
      expect(await organizationExists(secondOrg.id)).toBe(true);
      expect((await listOrgMembers(secondOrg.id)).map((m) => m.user_id)).toContain(member.user_id);

      await removeMember(secondOrg.id, member.user_id);
      await waitForPropagation(
        `${member.user_id} to leave ${secondOrg.id}`,
        () => listOrgMembers(secondOrg.id),
        (members) => !members.some((m) => m.user_id === member.user_id),
      );

      // A failed delete leaves the dialog open with the name still typed.
      const success = await watchToasts(page);
      await dialog.deleteButton.click();
      await success.expectSuccess(dialog.successMessage);
      const failures = watchMyOrgFailures(page);

      await completeOrganizationSignIn(page, route);
      await details.waitForLoaded();
      await expect(details.nameInput).toHaveValue(runOrg.orgName);
      await expect.poll(() => organizationExists(secondOrg.id)).toBe(false);
      expect(await organizationExists(runOrg.orgId)).toBe(true);
      expect(failures).toEqual([]);
    } finally {
      await deleteUser(member.user_id).catch(() => undefined);
    }
  });
});
