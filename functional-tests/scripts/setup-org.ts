/**
 * Creates the run's ephemeral organization and makes the CI user an admin of it.
 *
 * Runs **before** Playwright (and therefore before the example app's dev server)
 * because `VITE_AUTH0_ORGANIZATION` is baked in at server start.
 *
 * Before the chain, the tenant's Organization Template is ensured: read first and only created or
 * fixed when missing or different, like the step-up config below. One template serves every run.
 *
 * Chain (each step is required; a fresh org alone is useless, because the
 * components edit whichever org the *session* is scoped to):
 *   1. POST   /organizations                          — with branding colors required by the edit form schema
 *   2. POST   /organizations/{id}/enabled_connections — so the CI user can log in to it
 *   3. POST   /organizations/{id}/members             — add the CI user
 *   4. POST   /organizations/{id}/members/{uid}/roles — grant admin, or the token carries no `my_org` scopes
 *   4b. PUT   /organizations/{id}/organization-templates/{tid} — the template carries the My Org settings
 *                                                       (discovery policy, deletion behavior); a new org gets none
 *                                                       unless assigned. Skipped with a warning if the ensure failed
 *   5. PATCH  client refresh-token leeway             — overlapping exchanges (parallel mounts) die with
 *                                                       "invalid refresh token" without it; left in place by teardown
 *   6. Step-up MFA tenant config                      — OTP factor, MFA-in-Actions setting, and the step-up Action
 *                                                       bound to post-login. Each piece is read first and only written
 *                                                       when missing or different, so an already set-up tenant costs
 *                                                       a few GETs. Never removed: the Action only challenges users the
 *                                                       step-up spec flags, so leaving it bound can't affect other specs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { env, requireAllEnv } from '../env';
import {
  addMembers,
  appendPostLoginBinding,
  assignMemberRoles,
  createOrganization,
  createPostLoginAction,
  deleteOrganization,
  deployAction,
  enableConnection,
  enableCustomizeMfaInActions,
  enableGuardianFactor,
  assignOrganizationTemplate,
  createOrganizationTemplate,
  findConnectionIdByName,
  findPostLoginAction,
  findRoleIdByName,
  findUserIdByEmail,
  getAssignedOrganizationTemplate,
  getClientMyOrganizationSettings,
  getClientRefreshTokenPolicy,
  getCustomizeMfaInActions,
  listGuardianFactors,
  listOrganizationTemplates,
  listPostLoginBindings,
  type MyOrganizationSettings,
  type OrganizationTemplate,
  type OrganizationTemplateInput,
  setClientRefreshTokenLeeway,
  updateActionCode,
  updateOrganizationTemplate,
} from '../lib/management-api';
import { generateOrgName } from '../lib/org-name';
import { clearRunState, readRunState, writeRunState } from '../lib/run-state';

const dirname = path.dirname(fileURLToPath(import.meta.url));

const DEFAULT_CONNECTION_NAME = 'Universal-Components-Demo';
const DEFAULT_ADMIN_ROLE_NAME = 'admin';
const DEFAULT_ORG_TEMPLATE_NAME = 'Universal-Components-Org-Template';

async function discardStaleOrganization(): Promise<void> {
  const stale = readRunState();
  if (!stale) return;

  await deleteOrganization(stale.orgId).catch(() => undefined);
  clearRunState();
  console.log(`· discarded stale organization ${stale.orgName} (${stale.orgId})`);
}

const REFRESH_TOKEN_LEEWAY_SECONDS = 300;

async function ensureRefreshTokenLeeway(): Promise<void> {
  const clientId = env.FT_AUTH0_SPA_CLIENT_ID;

  try {
    const policy = await getClientRefreshTokenPolicy(clientId);
    if (policy?.rotation_type !== 'rotating') return;

    const current = policy.leeway ?? 0;
    if (current >= REFRESH_TOKEN_LEEWAY_SECONDS) {
      console.log(`· refresh-token rotation leeway already ${current}s`);
      return;
    }

    // Must send the whole policy — partial update wipes the MRRT `policies` the components depend on.
    await setClientRefreshTokenLeeway(clientId, policy, REFRESH_TOKEN_LEEWAY_SECONDS);
    console.log(
      `· refresh-token rotation leeway ${current}s → ${REFRESH_TOKEN_LEEWAY_SECONDS}s on client ${clientId}`,
    );
  } catch (error) {
    console.warn(
      `· warning: could not set refresh-token leeway (needs read:clients + update:clients): ${String(error)}`,
    );
  }
}

// Discovery starts off and admins may switch it either way, as in the examples bootstrap.
const DISCOVERY_POLICY = { default_value: false, allowed_values: [true, false] };

function sameValues(a: readonly string[] = [], b: readonly string[] = []): boolean {
  return JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
}

// A template that applies to an org replaces the client's My Org settings as a whole, so it copies them.
function desiredTemplate(
  name: string,
  adminRoleId: string,
  clientSettings: MyOrganizationSettings,
  makeDefault: boolean,
): OrganizationTemplateInput {
  const shared = Object.fromEntries(
    Object.entries({
      connection_profile_id: clientSettings.connection_profile_id,
      user_attribute_profile_id: clientSettings.user_attribute_profile_id,
      allowed_strategies: clientSettings.allowed_strategies,
      connection_deletion_behavior: clientSettings.connection_deletion_behavior,
      invitation_landing_client_id: clientSettings.invitation_landing_client_id,
      third_party_client_access: clientSettings.third_party_client_access,
    }).filter(([, value]) => value !== undefined),
  );
  return {
    name,
    is_default: makeDefault,
    organization_deletion_behavior: 'allow_if_empty',
    enforce_permission_ceiling: false,
    enforce_self_assignment_restriction: false,
    admin_roles_assignment: [adminRoleId],
    ...shared,
  };
}

function templateDrift(
  existing: OrganizationTemplate,
  desired: OrganizationTemplateInput,
  adminRoleId: string,
): Partial<OrganizationTemplateInput> {
  const patch: Partial<OrganizationTemplateInput> = {};
  if (desired.is_default && !existing.is_default) patch.is_default = true;

  const scalarKeys = [
    'organization_deletion_behavior',
    'enforce_permission_ceiling',
    'enforce_self_assignment_restriction',
    'connection_profile_id',
    'user_attribute_profile_id',
    'connection_deletion_behavior',
    'invitation_landing_client_id',
  ] as const;
  for (const key of scalarKeys) {
    if (desired[key] !== undefined && existing[key] !== desired[key]) {
      Object.assign(patch, { [key]: desired[key] });
    }
  }

  if (
    desired.allowed_strategies &&
    !sameValues(existing.allowed_strategies, desired.allowed_strategies)
  ) {
    patch.allowed_strategies = desired.allowed_strategies;
  }
  const access = desired.third_party_client_access;
  if (
    access &&
    (existing.third_party_client_access?.default_value !== access.default_value ||
      !sameValues(existing.third_party_client_access?.allowed_values, access.allowed_values))
  ) {
    patch.third_party_client_access = access;
  }
  // Keep roles added to the template by hand.
  if (!existing.admin_roles_assignment?.includes(adminRoleId)) {
    patch.admin_roles_assignment = [...(existing.admin_roles_assignment ?? []), adminRoleId];
  }
  return patch;
}

function discoveryPolicyMatches(policy: OrganizationTemplate['use_for_organization_discovery']) {
  return (
    policy?.default_value === DISCOVERY_POLICY.default_value &&
    sameValues(
      (policy.allowed_values ?? []).map(String),
      DISCOVERY_POLICY.allowed_values.map(String),
    )
  );
}

async function ensureOrgTemplate(name: string, adminRoleId: string): Promise<OrganizationTemplate> {
  const changes: string[] = [];

  try {
    const [templates, clientSettings] = await Promise.all([
      listOrganizationTemplates(),
      getClientMyOrganizationSettings(env.FT_AUTH0_SPA_CLIENT_ID),
    ]);
    if (!clientSettings) {
      throw new Error('the SPA client has no my_organization_configuration to copy');
    }

    // Never take the default flag from a template someone else made the default.
    const otherDefault = templates.find(
      (template) => template.is_default && template.name !== name,
    );
    const desired = desiredTemplate(name, adminRoleId, clientSettings, !otherDefault);

    let template = templates.find((existing) => existing.name === name);
    if (!template) {
      template = await createOrganizationTemplate(desired);
      changes.push('created it');
    } else {
      const patch = templateDrift(template, desired, adminRoleId);
      if (Object.keys(patch).length > 0) {
        template = { ...template, ...(await updateOrganizationTemplate(template.id, patch)) };
        changes.push(`fixed ${Object.keys(patch).join(', ')}`);
      }
    }

    // Create drops the policy's allowed_values, so it is always set in its own PATCH.
    if (!discoveryPolicyMatches(template.use_for_organization_discovery)) {
      template = {
        ...template,
        ...(await updateOrganizationTemplate(template.id, {
          use_for_organization_discovery: DISCOVERY_POLICY,
        })),
      };
      changes.push('set the discovery policy');
    }

    if (otherDefault) {
      console.warn(
        `· warning: "${otherDefault.name}" is the tenant's default template, so "${name}" was left non-default`,
      );
    }
    console.log(
      changes.length > 0
        ? `· organization template "${name}": ${changes.join(', ')}`
        : `· organization template "${name}" already in place`,
    );
    return template;
  } catch (error) {
    // Fail setup: discovery, org create/delete and guided setup specs all need the template.
    throw new Error(
      `organization template "${name}" not ensured${changes.length > 0 ? ` (done: ${changes.join(', ')})` : ''}: ${String(error)}`,
      { cause: error },
    );
  }
}

const STEP_UP_ACTION_NAME = 'ft-step-up-mfa';
const stepUpActionPath = path.resolve(dirname, '../tenant/step-up-action.js');

async function ensureStepUpTenantConfig(): Promise<void> {
  const changes: string[] = [];

  try {
    const [factors, settings] = await Promise.all([
      listGuardianFactors(),
      getCustomizeMfaInActions(),
    ]);
    if (!factors.some((factor) => factor.name === 'otp' && factor.enabled)) {
      await enableGuardianFactor('otp');
      changes.push('enabled the OTP factor');
    }
    if (settings.customize_mfa_in_postlogin_action !== true) {
      await enableCustomizeMfaInActions();
      changes.push('enabled MFA customization in Actions');
    }

    const code = fs.readFileSync(stepUpActionPath, 'utf8');
    let action = await findPostLoginAction(STEP_UP_ACTION_NAME);
    if (!action) {
      action = await createPostLoginAction(STEP_UP_ACTION_NAME, code);
      changes.push('created the step-up Action');
    } else if (action.code !== code) {
      action = await updateActionCode(action.id, code);
      changes.push('updated the step-up Action code');
    }
    if (!action.all_changes_deployed) {
      await deployAction(action.id);
      changes.push('deployed the step-up Action');
    }

    const bindings = await listPostLoginBindings();
    if (!bindings.some((binding) => binding.action?.name === STEP_UP_ACTION_NAME)) {
      await appendPostLoginBinding(STEP_UP_ACTION_NAME);
      changes.push('bound the step-up Action to post-login');
    }

    console.log(
      changes.length > 0
        ? `· step-up: ${changes.join(', ')}`
        : '· step-up tenant config already in place',
    );
  } catch (error) {
    console.warn(
      `· warning: step-up tenant config incomplete${changes.length > 0 ? ` (done: ${changes.join(', ')})` : ''}; ` +
        `specs/step-up.spec.ts will fail: ${String(error)}`,
    );
  }
}

async function main(): Promise<void> {
  requireAllEnv();

  const connectionName = process.env.FT_CONNECTION_NAME || DEFAULT_CONNECTION_NAME;
  const adminRoleName = process.env.FT_ADMIN_ROLE_NAME || DEFAULT_ADMIN_ROLE_NAME;
  const userEmail = env.FT_TEST_USER_EMAIL;

  await discardStaleOrganization();

  const templateName = process.env.FT_ORG_TEMPLATE_NAME || DEFAULT_ORG_TEMPLATE_NAME;
  const [connectionId, adminRoleId, userId] = await Promise.all([
    findConnectionIdByName(connectionName),
    findRoleIdByName(adminRoleName),
    findUserIdByEmail(userEmail),
  ]);
  if (!userId) throw new Error(`No user found with email ${userEmail}`);

  const template = await ensureOrgTemplate(templateName, adminRoleId);

  const orgName = generateOrgName();
  const organization = await createOrganization({
    name: orgName,
    display_name: `FT ${orgName}`,
    branding: {
      logo_url: 'https://cdn.auth0.com/website/bob/press/logo-light.png',
      colors: { primary: '#635dff', page_background: '#f4f4f8' },
    },
  });

  try {
    await enableConnection(organization.id, connectionId);
    await addMembers(organization.id, [userId]);
    await assignMemberRoles(organization.id, userId, [adminRoleId]);
    const assigned = await getAssignedOrganizationTemplate(organization.id);
    if (assigned?.id !== template.id) {
      await assignOrganizationTemplate(organization.id, template.id);
    }
  } catch (error) {
    await deleteOrganization(organization.id).catch(() => undefined);
    throw error;
  }

  writeRunState({ orgId: organization.id, orgName });

  fs.rmSync(path.resolve(dirname, '../.auth'), { recursive: true, force: true });

  await ensureRefreshTokenLeeway();
  await ensureStepUpTenantConfig();

  console.log(`✔ ephemeral organization ${orgName} (${organization.id})`);
  console.log(
    `  admin: ${userEmail} · connection: ${connectionName} · role: ${adminRoleName}` +
      (template ? ` · template: ${templateName}` : ''),
  );
}

await main();
