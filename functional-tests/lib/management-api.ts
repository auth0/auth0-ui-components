/**
 * Management API client for test setup, teardown, and independent verification.
 * Uses M2M credentials (not the end-user session) so reads here confirm what the component actually persisted.
 */

import { env } from '../env';

import { POLL_TIMEOUT_MS } from './poll';

const API_VERSION_PATH = 'api/v2';

interface TokenCache {
  accessToken: string;
  expiresAt: number;
}

let tokenCache: TokenCache | undefined;

function domain(): string {
  return env.FT_AUTH0_DOMAIN;
}

async function getAccessToken(): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 30_000) {
    return tokenCache.accessToken;
  }

  const MAX_TOKEN_RETRIES = 3;
  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_TOKEN_RETRIES; attempt += 1) {
    try {
      const response = await fetch(`https://${domain()}/oauth/token`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          grant_type: 'client_credentials',
          client_id: env.FT_AUTH0_MGMT_CLIENT_ID,
          client_secret: env.FT_AUTH0_MGMT_CLIENT_SECRET,
          audience: `https://${domain()}/${API_VERSION_PATH}/`,
        }),
        signal: AbortSignal.timeout(10_000),
      });

      if (!response.ok) {
        throw new Error(
          `Management API token request failed: ${response.status} ${await response.text()}`,
        );
      }

      const body = (await response.json()) as { access_token: string; expires_in: number };
      tokenCache = {
        accessToken: body.access_token,
        expiresAt: Date.now() + body.expires_in * 1000,
      };

      return tokenCache.accessToken;
    } catch (error) {
      lastError = error;
      if (attempt < MAX_TOKEN_RETRIES - 1) await sleep(2 ** attempt * 500);
    }
  }

  throw lastError;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const MAX_RATE_LIMIT_RETRIES = 4;
const MAX_SERVER_ERROR_RETRIES = 2;
// Auth0's Retry-After can be tens of seconds, so cap it or a rate limit just times the test out.
const MAX_RETRY_AFTER_MS = 5_000;

// Space requests out to stay under Auth0's per-tenant rate limit rather than trip it and recover via
// 429 backoff — that backoff was the real cause of the CI-only flakes.
// Tune this to the tenant's rate limit; it can be lowered once the dedicated FT tenant's limit is raised.
const MIN_REQUEST_INTERVAL_MS = 250;
let nextRequestAt = 0;

async function rateLimitGate(): Promise<void> {
  const now = Date.now();
  const wait = Math.max(0, nextRequestAt - now);
  nextRequestAt = Math.max(now, nextRequestAt) + MIN_REQUEST_INTERVAL_MS;
  if (wait > 0) await sleep(wait);
}

// ms to wait before retrying, or null to give up. 5xx is retried (seen on POST /users); createOrRecover
// then absorbs the 409 a retried create can land on.
function retryWaitMs(response: Response, attempt: number): number | null {
  if (response.status === 429) {
    if (attempt >= MAX_RATE_LIMIT_RETRIES) return null;
    const retryAfterSeconds = Number(response.headers.get('retry-after'));
    const wait =
      Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
        ? retryAfterSeconds * 1000
        : 2 ** attempt * 500;
    return Math.min(wait, MAX_RETRY_AFTER_MS);
  }

  if (response.status >= 500 && attempt < MAX_SERVER_ERROR_RETRIES) {
    return 2 ** attempt * 500;
  }

  return null;
}

// Carries the HTTP status so callers can branch on it without parsing the message.
export class ManagementApiError extends Error {
  constructor(
    readonly status: number,
    method: string,
    path: string,
    body: string,
  ) {
    super(`Management API ${method} ${path} failed: ${status} ${body}`);
    this.name = 'ManagementApiError';
  }
}

async function mgmt<T>(method: string, path: string, body?: unknown): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    const token = await getAccessToken();
    await rateLimitGate();

    let response: Response;
    try {
      response = await fetch(`https://${domain()}/${API_VERSION_PATH}/${path}`, {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
    } catch (error) {
      if (attempt < MAX_SERVER_ERROR_RETRIES) {
        await sleep(2 ** attempt * 500);
        continue;
      }
      throw error;
    }

    const waitMs = retryWaitMs(response, attempt);
    if (waitMs !== null) {
      await sleep(waitMs);
      continue;
    }

    if (!response.ok) {
      throw new ManagementApiError(response.status, method, path, await response.text());
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
      return undefined as T;
    }

    return (await response.json()) as T;
  }
}

/**
 * Polls until a Management API read reflects a prior write.
 *
 * Auth0 is eventually consistent — reading immediately after a write can miss it,
 * making a spec fail for a reason unrelated to the code under test.
 *
 * @param description - Included in the timeout error message.
 * @param read - Performs the read.
 * @param isReady - Returns true once the read reflects the write.
 * @returns The first value for which `isReady` returned true.
 */
export async function waitForPropagation<T>(
  description: string,
  read: () => Promise<T>,
  isReady: (value: T) => boolean,
): Promise<T> {
  const timeoutMs = POLL_TIMEOUT_MS;
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;

  for (;;) {
    last = await read().catch(() => undefined as T | undefined);
    if (last !== undefined && isReady(last)) return last;
    if (Date.now() >= deadline) {
      throw new Error(
        `Timed out after ${timeoutMs}ms waiting for ${description}. ` +
          `Last read: ${JSON.stringify(last)}`,
      );
    }
    await sleep(500);
  }
}

// Runs `create`; on a 409 conflict, reads the resource back via `recover`. Callers must use a
// name/email unique to this run, so a 409 can only be an earlier timed-out attempt of this same
// create having already committed — never a different resource.
async function createOrRecover<T>(create: () => Promise<T>, recover: () => Promise<T>): Promise<T> {
  try {
    return await create();
  } catch (error) {
    if (!(error instanceof ManagementApiError) || error.status !== 409) throw error;
    return recover();
  }
}

export interface OrganizationBranding {
  logo_url?: string;
  colors?: { primary?: string; page_background?: string };
}

export interface Organization {
  id: string;
  name: string;
  display_name?: string;
  branding?: OrganizationBranding;
}

export interface CreateOrganizationInput {
  name: string;
  display_name: string;
  branding?: OrganizationBranding;
}

export function createOrganization(input: CreateOrganizationInput): Promise<Organization> {
  return createOrRecover(
    () => mgmt<Organization>('POST', 'organizations', input),
    () => getOrganizationByName(input.name),
  );
}

export function getOrganization(organizationId: string): Promise<Organization> {
  return mgmt<Organization>('GET', `organizations/${organizationId}`);
}

export async function organizationExists(organizationId: string): Promise<boolean> {
  try {
    await getOrganization(organizationId);
    return true;
  } catch (error) {
    if (error instanceof ManagementApiError && error.status === 404) return false;
    throw error;
  }
}

export function getOrganizationByName(name: string): Promise<Organization> {
  return mgmt<Organization>('GET', `organizations/name/${name}`);
}

export async function findOrganizationByName(name: string): Promise<Organization | undefined> {
  try {
    return await getOrganizationByName(name);
  } catch (error) {
    if (error instanceof ManagementApiError && error.status === 404) return undefined;
    throw error;
  }
}

export function deleteOrganization(organizationId: string): Promise<void> {
  return mgmt<void>('DELETE', `organizations/${organizationId}`);
}

// For orgs a spec may already have deleted through the UI.
export async function deleteOrganizationIfExists(organizationId: string): Promise<void> {
  try {
    await deleteOrganization(organizationId);
  } catch (error) {
    if (error instanceof ManagementApiError && error.status === 404) return;
    throw error;
  }
}

export interface DiscoveryPolicy {
  default_value: boolean;
  allowed_values: boolean[];
}

export interface ThirdPartyClientAccess {
  default_value: string;
  allowed_values: string[];
}

// The My Organization settings a client and a template share.
export interface MyOrganizationSettings {
  connection_profile_id?: string;
  user_attribute_profile_id?: string;
  allowed_strategies?: string[];
  connection_deletion_behavior?: string;
  invitation_landing_client_id?: string;
  third_party_client_access?: ThirdPartyClientAccess;
}

export interface OrganizationTemplate extends MyOrganizationSettings {
  id: string;
  name: string;
  is_default?: boolean;
  organization_deletion_behavior?: string;
  enforce_permission_ceiling?: boolean;
  enforce_self_assignment_restriction?: boolean;
  admin_roles_assignment?: string[] | null;
  use_for_organization_discovery?: DiscoveryPolicy;
}

export type OrganizationTemplateInput = Omit<OrganizationTemplate, 'id'>;

export async function listOrganizationTemplates(): Promise<OrganizationTemplate[]> {
  const { organization_templates } = await mgmt<{ organization_templates: OrganizationTemplate[] }>(
    'GET',
    'organization-templates',
  );
  return organization_templates;
}

export function createOrganizationTemplate(
  input: OrganizationTemplateInput,
): Promise<OrganizationTemplate> {
  return createOrRecover(
    () => mgmt<OrganizationTemplate>('POST', 'organization-templates', input),
    async () => {
      const existing = (await listOrganizationTemplates()).find(
        (template) => template.name === input.name,
      );
      if (!existing) throw new Error(`Organization template "${input.name}" not found after a 409`);
      return existing;
    },
  );
}

export function updateOrganizationTemplate(
  templateId: string,
  patch: Partial<OrganizationTemplateInput>,
): Promise<OrganizationTemplate> {
  return mgmt<OrganizationTemplate>(
    'PATCH',
    `organization-templates/${encodeURIComponent(templateId)}`,
    patch,
  );
}

export async function getAssignedOrganizationTemplate(
  organizationId: string,
): Promise<OrganizationTemplate | null> {
  try {
    return await mgmt<OrganizationTemplate>(
      'GET',
      `organizations/${organizationId}/organization-templates`,
    );
  } catch (error) {
    if (error instanceof ManagementApiError && error.status === 404) return null;
    throw error;
  }
}

export function assignOrganizationTemplate(
  organizationId: string,
  templateId: string,
): Promise<void> {
  return mgmt<void>(
    'PUT',
    `organizations/${organizationId}/organization-templates/${encodeURIComponent(templateId)}`,
  );
}

export function enableConnection(organizationId: string, connectionId: string): Promise<void> {
  return mgmt<void>('POST', `organizations/${organizationId}/enabled_connections`, {
    connection_id: connectionId,
    assign_membership_on_login: false,
    is_signup_enabled: false,
  });
}

export interface DiscoveryDomain {
  id: string;
  domain: string;
  status: 'pending' | 'verified';
  use_for_organization_discovery?: boolean;
}

// Leaving useForOrganizationDiscovery out stores true, whatever the template's default.
export function createDiscoveryDomain(
  organizationId: string,
  domainName: string,
  status: DiscoveryDomain['status'] = 'pending',
  useForOrganizationDiscovery?: boolean,
): Promise<DiscoveryDomain> {
  return createOrRecover(
    () =>
      mgmt<DiscoveryDomain>('POST', `organizations/${organizationId}/discovery-domains`, {
        domain: domainName,
        status,
        ...(useForOrganizationDiscovery === undefined
          ? {}
          : { use_for_organization_discovery: useForOrganizationDiscovery }),
      }),
    async () => {
      const existing = await getDiscoveryDomainByName(organizationId, domainName);
      if (!existing) throw new Error(`Discovery domain "${domainName}" not found after a 409`);
      return existing;
    },
  );
}

export function getDiscoveryDomain(
  organizationId: string,
  discoveryDomainId: string,
): Promise<DiscoveryDomain> {
  return mgmt<DiscoveryDomain>(
    'GET',
    `organizations/${organizationId}/discovery-domains/${discoveryDomainId}`,
  );
}

export async function getDiscoveryDomainByName(
  organizationId: string,
  domainName: string,
): Promise<DiscoveryDomain | null> {
  try {
    return await mgmt<DiscoveryDomain>(
      'GET',
      `organizations/${organizationId}/discovery-domains/name/${encodeURIComponent(domainName)}`,
    );
  } catch (error) {
    if (error instanceof ManagementApiError && error.status === 404) return null;
    throw error;
  }
}

export async function discoveryDomainExists(
  organizationId: string,
  discoveryDomainId: string,
): Promise<boolean> {
  try {
    await mgmt<DiscoveryDomain>(
      'GET',
      `organizations/${organizationId}/discovery-domains/${discoveryDomainId}`,
    );
    return true;
  } catch (error) {
    if (error instanceof ManagementApiError && error.status === 404) return false;
    throw error;
  }
}

// Tolerates 404 so cleanup after a test that already deleted the domain through the UI is a no-op.
export async function deleteDiscoveryDomain(
  organizationId: string,
  discoveryDomainId: string,
): Promise<void> {
  try {
    await mgmt<void>(
      'DELETE',
      `organizations/${organizationId}/discovery-domains/${discoveryDomainId}`,
    );
  } catch (error) {
    if (!(error instanceof ManagementApiError) || error.status !== 404) throw error;
  }
}

export interface SsoProvider {
  id: string;
  name: string;
  display_name?: string;
  strategy: string;
  options?: Record<string, unknown>;
  enabled_clients?: string[];
}

export function getConnection(connectionId: string): Promise<SsoProvider> {
  return mgmt<SsoProvider>('GET', `connections/${encodeURIComponent(connectionId)}`);
}

// A provider's assigned domains live on its connection as options.domain_aliases.
export async function getConnectionDomainAliases(connectionId: string): Promise<unknown> {
  return (await getConnection(connectionId)).options?.domain_aliases ?? [];
}

export async function connectionExists(connectionId: string): Promise<boolean> {
  try {
    await getConnection(connectionId);
    return true;
  } catch (error) {
    if (error instanceof ManagementApiError && error.status === 404) return false;
    throw error;
  }
}

export function deleteSsoProvider(connectionId: string): Promise<void> {
  return mgmt<void>('DELETE', `connections/${encodeURIComponent(connectionId)}`);
}

export async function getScimConfiguration(
  connectionId: string,
): Promise<Record<string, unknown> | null> {
  try {
    return await mgmt<Record<string, unknown>>(
      'GET',
      `connections/${encodeURIComponent(connectionId)}/scim-configuration`,
    );
  } catch (error) {
    if (error instanceof ManagementApiError && error.status === 404) return null;
    throw error;
  }
}

export interface ScimTokenRecord {
  token_id: string;
  scopes?: string[];
  created_at?: string;
  valid_until?: string;
}

export function listScimTokens(connectionId: string): Promise<ScimTokenRecord[]> {
  return mgmt<ScimTokenRecord[]>(
    'GET',
    `connections/${encodeURIComponent(connectionId)}/scim-configuration/tokens`,
  );
}

export async function deleteScimToken(connectionId: string, tokenId: string): Promise<void> {
  try {
    await mgmt<void>(
      'DELETE',
      `connections/${encodeURIComponent(connectionId)}/scim-configuration/tokens/${encodeURIComponent(tokenId)}`,
    );
  } catch (error) {
    if (!(error instanceof ManagementApiError) || error.status !== 404) throw error;
  }
}

export interface ConnectionProfile {
  id: string;
  name: string;
  provisioning?: {
    scim?: {
      tokens?: { scopes?: string[]; default_expiry?: number; max_allowed_expiry?: number };
    };
  };
}

export async function listConnectionProfiles(): Promise<ConnectionProfile[]> {
  const { connection_profiles } = await mgmt<{ connection_profiles: ConnectionProfile[] }>(
    'GET',
    'connection-profiles',
  );
  return connection_profiles;
}

export type OrgAccessLevel = 'none' | 'readonly' | 'limited' | 'full';

export interface OrgConnection {
  connection_id: string;
  is_enabled: boolean;
  show_as_button?: boolean;
  assign_membership_on_login?: boolean;
  organization_access_level?: OrgAccessLevel;
  organization_member_access_level?: OrgAccessLevel;
}

export function getOrgConnection(
  organizationId: string,
  connectionId: string,
): Promise<OrgConnection> {
  return mgmt<OrgConnection>(
    'GET',
    `organizations/${organizationId}/connections/${encodeURIComponent(connectionId)}`,
  );
}

export function updateOrgConnection(
  organizationId: string,
  connectionId: string,
  patch: Partial<Omit<OrgConnection, 'connection_id'>>,
): Promise<OrgConnection> {
  return mgmt<OrgConnection>(
    'PATCH',
    `organizations/${organizationId}/connections/${encodeURIComponent(connectionId)}`,
    patch,
  );
}

// Every connection attached to the org, on or off; check is_enabled for the switch state.
export function listOrgConnections(
  organizationId: string,
): Promise<Array<{ connection_id: string; is_enabled: boolean }>> {
  return mgmt('GET', `organizations/${organizationId}/connections?per_page=100`);
}

const CONNECTIONS_PAGE_SIZE = 100;
const MAX_CONNECTION_PAGES = 10;

// Lists every connection on the tenant. Pages through them, because one page quietly hides the rest
// and a lookup would then fail to find a connection we just made. Stops after the first short page.
export async function listConnections(): Promise<Array<{ id: string; name: string }>> {
  const all: Array<{ id: string; name: string }> = [];

  for (let page = 0; page < MAX_CONNECTION_PAGES; page += 1) {
    const batch = await mgmt<Array<{ id: string; name: string }>>(
      'GET',
      `connections?per_page=${CONNECTIONS_PAGE_SIZE}&page=${page}`,
    );
    all.push(...batch);
    if (batch.length < CONNECTIONS_PAGE_SIZE) break;
  }

  return all;
}

// identityProviders.create() stores the connection as `con-org-{orgId}-{name}` —
// match by suffix so specs can look up by the name typed in the wizard.
export async function findSsoConnectionIdByProviderName(providerName: string): Promise<string> {
  let match: { id: string; name: string } | undefined;

  await waitForPropagation(
    `SSO connection ending in "${providerName}" to appear on tenant ${domain()}`,
    async () => {
      const connections = await listConnections();
      match = connections.find((connection) => connection.name.endsWith(`-${providerName}`));
      return match !== undefined;
    },
    (found) => found,
  );

  if (!match) {
    throw new Error(`SSO connection ending in "${providerName}" not found on tenant ${domain()}`);
  }
  return match.id;
}

// Requires `read:clients`.
export async function getClientMyOrganizationSettings(
  clientId: string,
): Promise<MyOrganizationSettings | undefined> {
  const client = await mgmt<{ my_organization_configuration?: MyOrganizationSettings }>(
    'GET',
    `clients/${encodeURIComponent(clientId)}?fields=my_organization_configuration&include_fields=true`,
  );
  return client.my_organization_configuration;
}

export interface ClientRefreshTokenPolicy {
  rotation_type?: string;
  leeway?: number;
  [key: string]: unknown;
}

// Requires `read:clients` on the M2M app; used by the setup preflight only.
export async function getClientRefreshTokenPolicy(
  clientId: string,
): Promise<ClientRefreshTokenPolicy | undefined> {
  const client = await mgmt<{ refresh_token?: ClientRefreshTokenPolicy }>(
    'GET',
    `clients/${encodeURIComponent(clientId)}?fields=refresh_token`,
  );
  return client.refresh_token;
}

/**
 * Sets a client's refresh-token rotation leeway, preserving every other field.
 *
 * Requires `update:clients`. The full policy must be passed in (read it with
 * `getClientRefreshTokenPolicy`) because this endpoint replaces the whole `refresh_token`
 * object — patching `{ leeway }` alone is rejected, and patching without `policies` would
 * wipe the MRRT scope policies the components depend on.
 *
 * @param clientId - Client to update.
 * @param policy - The client's current refresh-token policy, read immediately before.
 * @param leewaySeconds - Grace period during which the previous refresh token stays valid.
 */
export function setClientRefreshTokenLeeway(
  clientId: string,
  policy: ClientRefreshTokenPolicy,
  leewaySeconds: number,
): Promise<void> {
  return mgmt<void>('PATCH', `clients/${encodeURIComponent(clientId)}`, {
    refresh_token: { ...policy, leeway: leewaySeconds },
  });
}

export function addMembers(organizationId: string, userIds: string[]): Promise<void> {
  return mgmt<void>('POST', `organizations/${organizationId}/members`, { members: userIds });
}

export function assignMemberRoles(
  organizationId: string,
  userId: string,
  roleIds: string[],
): Promise<void> {
  return mgmt<void>(
    'POST',
    `organizations/${organizationId}/members/${encodeURIComponent(userId)}/roles`,
    { roles: roleIds },
  );
}

export async function findConnectionIdByName(name: string): Promise<string> {
  const connections = await listConnections();
  const match = connections.find((connection) => connection.name === name);
  if (!match) {
    throw new Error(`Connection "${name}" not found on tenant ${domain()}`);
  }
  return match.id;
}

export async function findRoleIdByName(name: string): Promise<string> {
  const roles = await mgmt<Array<{ id: string; name: string }>>(
    'GET',
    `roles?name_filter=${encodeURIComponent(name)}&per_page=100`,
  );
  const match = roles.find((role) => role.name === name);
  if (!match) {
    throw new Error(`Role "${name}" not found on tenant ${domain()}`);
  }
  return match.id;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
}

export function createRole(input: { name: string; description?: string }): Promise<Role> {
  return createOrRecover(
    () => mgmt<Role>('POST', 'roles', input),
    async () => ({
      id: await waitForPropagation(
        `the role "${input.name}" created by a retried POST /roles to be readable`,
        () => findRoleIdByName(input.name),
        Boolean,
      ),
      name: input.name,
      description: input.description,
    }),
  );
}

export function deleteRole(roleId: string): Promise<void> {
  return mgmt<void>('DELETE', `roles/${encodeURIComponent(roleId)}`);
}

export async function findUserIdByEmail(email: string): Promise<string | undefined> {
  const users = await mgmt<Array<{ user_id: string; email: string }>>(
    'GET',
    `users-by-email?email=${encodeURIComponent(email)}`,
  );
  return users[0]?.user_id;
}

// These return the first 100 only; the stale-resource cleanup works in batches of 100.
export function listOrganizations(): Promise<Organization[]> {
  return mgmt<Organization[]>('GET', 'organizations?per_page=100');
}

export function listRolesByPrefix(prefix: string): Promise<Role[]> {
  return mgmt<Role[]>('GET', `roles?name_filter=${encodeURIComponent(prefix)}&per_page=100`);
}

export interface UserRecord {
  user_id: string;
  email?: string;
  created_at: string;
  identities: Array<{ provider: string; connection: string }>;
}

export function listUsersOnConnection(connectionName: string): Promise<UserRecord[]> {
  const query = new URLSearchParams({
    q: `identities.connection:"${connectionName}"`,
    search_engine: 'v3',
    fields: 'user_id,email,created_at,identities',
    sort: 'created_at:1',
    per_page: '100',
  });
  return mgmt<UserRecord[]>('GET', `users?${query}`);
}

export function listUsersByEmail(email: string): Promise<UserRecord[]> {
  return mgmt<UserRecord[]>('GET', `users-by-email?email=${encodeURIComponent(email)}`);
}

export interface CreateUserInput {
  email: string;
  password: string;
  name?: string;
  connectionName: string;
  appMetadata?: Record<string, unknown>;
}

export interface User {
  user_id: string;
  email: string;
  name?: string;
}

export function createUser(input: CreateUserInput): Promise<User> {
  return createOrRecover(
    () =>
      mgmt<User>('POST', 'users', {
        email: input.email,
        password: input.password,
        name: input.name,
        connection: input.connectionName,
        email_verified: true,
        ...(input.appMetadata ? { app_metadata: input.appMetadata } : {}),
      }),
    async () => ({
      user_id: (await waitForPropagation(
        `the user for ${input.email} created by a retried POST /users to be readable`,
        () => findUserIdByEmail(input.email),
        Boolean,
      )) as string,
      email: input.email,
      name: input.name,
    }),
  );
}

export function deleteUser(userId: string): Promise<void> {
  return mgmt<void>('DELETE', `users/${encodeURIComponent(userId)}`);
}

// PUT replaces every MFA method on the user, so a retried setup still ends with exactly this secret.
// Requires `update:authentication_methods`.
export async function setTotpAuthenticator(userId: string, totpSecret: string): Promise<void> {
  await mgmt<unknown>('PUT', `users/${encodeURIComponent(userId)}/authentication-methods`, [
    { type: 'totp', name: 'FT step-up', totp_secret: totpSecret },
  ]);
}

export interface OrgMember {
  user_id: string;
  email?: string;
  name?: string;
  roles?: Array<{ id: string; name: string }>;
}

export function listOrgMembers(organizationId: string): Promise<OrgMember[]> {
  return mgmt<OrgMember[]>(
    'GET',
    `organizations/${organizationId}/members?fields=user_id,email,name,roles&per_page=100`,
  );
}

export function listOrgMemberRoles(
  organizationId: string,
  userId: string,
): Promise<Array<{ id: string; name: string }>> {
  return mgmt<Array<{ id: string; name: string }>>(
    'GET',
    `organizations/${organizationId}/members/${encodeURIComponent(userId)}/roles`,
  );
}

export async function waitForOrgMember(organizationId: string, userId: string): Promise<void> {
  await waitForPropagation(
    `user ${userId} to appear as a member of ${organizationId}`,
    () => listOrgMembers(organizationId),
    (members) => members.some((member) => member.user_id === userId),
  );
}

export async function waitForMemberRole(
  organizationId: string,
  userId: string,
  roleId: string,
): Promise<void> {
  await waitForPropagation(
    `role ${roleId} to be assigned to ${userId} in ${organizationId}`,
    () => listOrgMemberRoles(organizationId, userId),
    (roles) => roles.some((role) => role.id === roleId),
  );
}

// Removes from org membership — does not delete the user account.
export function removeMember(organizationId: string, userId: string): Promise<void> {
  return mgmt<void>('DELETE', `organizations/${organizationId}/members`, { members: [userId] });
}

export interface Invitation {
  id: string;
  invitee: { email: string };
  invitation_url?: string;
  roles?: string[];
}

export function createInvitation(
  organizationId: string,
  input: {
    email: string;
    inviterName: string;
    clientId: string;
    roles?: string[];
    connectionId?: string;
    sendInvitationEmail?: boolean;
  },
): Promise<Invitation> {
  return mgmt<Invitation>('POST', `organizations/${organizationId}/invitations`, {
    inviter: { name: input.inviterName },
    invitee: { email: input.email },
    client_id: input.clientId,
    ...(input.roles ? { roles: input.roles } : {}),
    ...(input.connectionId ? { connection_id: input.connectionId } : {}),
    ...(input.sendInvitationEmail !== undefined
      ? { send_invitation_email: input.sendInvitationEmail }
      : {}),
  });
}

export function listOrgInvitations(organizationId: string): Promise<Invitation[]> {
  return mgmt<Invitation[]>('GET', `organizations/${organizationId}/invitations`);
}

export async function waitForOrgInvitation(organizationId: string, email: string): Promise<void> {
  await waitForPropagation(
    `an invitation for ${email} to be listed on ${organizationId}`,
    () => listOrgInvitations(organizationId),
    (invitations) => invitations.some((invitation) => invitation.invitee.email === email),
  );
}

export function deleteInvitation(organizationId: string, invitationId: string): Promise<void> {
  return mgmt<void>(
    'DELETE',
    `organizations/${organizationId}/invitations/${encodeURIComponent(invitationId)}`,
  );
}

export interface Action {
  id: string;
  name: string;
  code: string;
  status?: string;
  all_changes_deployed?: boolean;
}

const POST_LOGIN = 'post-login';

export async function findPostLoginAction(name: string): Promise<Action | undefined> {
  const { actions } = await mgmt<{ actions: Action[] }>(
    'GET',
    `actions/actions?actionName=${encodeURIComponent(name)}&triggerId=${POST_LOGIN}`,
  );
  return actions.find((action) => action.name === name);
}

export function createPostLoginAction(name: string, code: string): Promise<Action> {
  return mgmt<Action>('POST', 'actions/actions', {
    name,
    code,
    runtime: 'node22',
    supported_triggers: [{ id: POST_LOGIN, version: 'v3' }],
  });
}

export function updateActionCode(actionId: string, code: string): Promise<Action> {
  return mgmt<Action>('PATCH', `actions/actions/${encodeURIComponent(actionId)}`, { code });
}

// Deploying a draft that is still building is rejected, so wait for the build first.
export async function deployAction(actionId: string): Promise<void> {
  const built = await waitForPropagation(
    `action ${actionId} to finish building`,
    () => mgmt<Action>('GET', `actions/actions/${encodeURIComponent(actionId)}`),
    (action) => action.status === 'built' || action.status === 'failed',
  );
  if (built.status === 'failed') throw new Error(`Action ${actionId} failed to build`);
  await mgmt<unknown>('POST', `actions/actions/${encodeURIComponent(actionId)}/deploy`);
}

interface TriggerBinding {
  id: string;
  display_name: string;
  action?: { name: string };
}

export async function listPostLoginBindings(): Promise<TriggerBinding[]> {
  const { bindings } = await mgmt<{ bindings: TriggerBinding[] }>(
    'GET',
    `actions/triggers/${POST_LOGIN}/bindings?per_page=100`,
  );
  return bindings;
}

// PATCH replaces the whole list, so every existing binding is sent back unchanged ahead of the new one.
export async function appendPostLoginBinding(actionName: string): Promise<void> {
  const existing = await listPostLoginBindings();
  await mgmt<unknown>('PATCH', `actions/triggers/${POST_LOGIN}/bindings`, {
    bindings: [
      ...existing.map((binding) => ({
        ref: { type: 'binding_id', value: binding.id },
        display_name: binding.display_name,
      })),
      { ref: { type: 'action_name', value: actionName }, display_name: actionName },
    ],
  });
}

export function listGuardianFactors(): Promise<Array<{ name: string; enabled: boolean }>> {
  return mgmt('GET', 'guardian/factors');
}

export function enableGuardianFactor(name: string): Promise<void> {
  return mgmt<void>('PUT', `guardian/factors/${encodeURIComponent(name)}`, { enabled: true });
}

export function getCustomizeMfaInActions(): Promise<{
  customize_mfa_in_postlogin_action?: boolean;
}> {
  return mgmt(
    'GET',
    'tenants/settings?fields=customize_mfa_in_postlogin_action&include_fields=true',
  );
}

export function enableCustomizeMfaInActions(): Promise<void> {
  return mgmt<void>('PATCH', 'tenants/settings', { customize_mfa_in_postlogin_action: true });
}
