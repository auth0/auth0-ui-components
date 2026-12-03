import { env } from '../env';
import {
  addMembers,
  assignMemberRoles,
  assignOrganizationTemplate,
  createOrganization,
  deleteOrganizationIfExists,
  enableConnection,
  findConnectionIdByName,
  findRoleIdByName,
  findUserIdByEmail,
  getAssignedOrganizationTemplate,
  listOrganizationTemplates,
  waitForMemberRole,
  waitForPropagation,
} from '../lib/management-api';
import { generateOrgName } from '../lib/org-name';

import { test as authTest } from './auth.fixture';

export interface SecondOrg {
  id: string;
  name: string;
  displayName: string;
}

const connectionName = process.env.FT_CONNECTION_NAME || 'Universal-Components-Demo';
const adminRoleName = process.env.FT_ADMIN_ROLE_NAME || 'admin';
const templateName = process.env.FT_ORG_TEMPLATE_NAME || 'Universal-Components-Org-Template';

/**
 * A throwaway org B the CI user can sign in to as admin, set up like the run org. B needs the
 * template too: a new org gets none, and the template sets its deletion behavior.
 */
async function createSecondOrg(): Promise<SecondOrg> {
  const [connectionId, adminRoleId, userId, templates] = await Promise.all([
    findConnectionIdByName(connectionName),
    findRoleIdByName(adminRoleName),
    findUserIdByEmail(env.FT_TEST_USER_EMAIL),
    listOrganizationTemplates(),
  ]);
  if (!userId) throw new Error(`No user found with email ${env.FT_TEST_USER_EMAIL}`);
  const template = templates.find((candidate) => candidate.name === templateName);
  if (!template) throw new Error(`Organization template "${templateName}" not found`);
  // The delete tests rely on this rule: the refusal while B has another member, then the delete.
  if (template.organization_deletion_behavior !== 'allow_if_empty') {
    throw new Error(
      `Template "${templateName}" has organization_deletion_behavior ${template.organization_deletion_behavior}, not allow_if_empty`,
    );
  }

  const name = generateOrgName();
  const displayName = `FT Second ${name}`;
  const organization = await createOrganization({
    name,
    display_name: displayName,
    branding: {
      logo_url: 'https://cdn.auth0.com/website/bob/press/logo-light.png',
      colors: { primary: '#635dff', page_background: '#f4f4f8' },
    },
  });

  try {
    await enableConnection(organization.id, connectionId);
    await addMembers(organization.id, [userId]);
    await assignMemberRoles(organization.id, userId, [adminRoleId]);
    await assignOrganizationTemplate(organization.id, template.id);
    await waitForPropagation(
      `template ${template.name} to be assigned to ${organization.id}`,
      () => getAssignedOrganizationTemplate(organization.id),
      (assigned) => assigned?.id === template.id,
    );
    await waitForMemberRole(organization.id, userId, adminRoleId);
  } catch (error) {
    await deleteOrganizationIfExists(organization.id).catch(() => undefined);
    throw error;
  }

  return { id: organization.id, name, displayName };
}

export const test = authTest.extend<{ secondOrg: SecondOrg }>({
  // eslint-disable-next-line no-empty-pattern
  secondOrg: async ({}, provide) => {
    const organization = await createSecondOrg();
    try {
      await provide(organization);
    } finally {
      await deleteOrganizationIfExists(organization.id);
    }
  },
});

export { expect } from './auth.fixture';
