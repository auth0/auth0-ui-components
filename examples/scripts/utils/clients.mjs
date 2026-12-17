import { $ } from "execa"
import ora from "ora"

import { auth0ApiCall, auth0ApiGetAll, throwIfApiError } from "./auth0-api.mjs"
import { ChangeAction, createChangeItem } from "./change-plan.mjs"

// Constants
export const APP_BASE_URL = "http://localhost:5173"
// Application Login URI (initiate_login_uri) must be https and doesn't allow
// localhost — required by Auth0 to generate organization invitation URLs.
export const APP_LOGIN_URI = "https://127.0.0.1:5173"

export function requireClientSecret(client, name) {
  if (!client?.client_secret) {
    throw new Error(
      `The ${name} client's secret wasn't returned, even with auth0 apps show --reveal-secrets, so it can't be written to .env.local. The Auth0 CLI login needs the read:client_keys scope to read it. An interactive "auth0 login" requests it, but a client-credentials login only has the scopes its application was granted. Log in again with that scope and run the bootstrap again.`
    )
  }
  return client
}

// Auth0 CLI 1.38 and later leave client_secret out of every `auth0 api` response unless
// --reveal-secrets is passed, and `apps show --reveal-secrets` works on every version.
async function revealClientSecret(clientId) {
  try {
    const { stdout } = await $`auth0 apps show ${clientId} --reveal-secrets --json --no-input`
    return JSON.parse(stdout)?.client_secret || undefined
  } catch {
    return undefined
  }
}

// The CLI exits 0 on API errors, so an error body can come back as the read-back client.
// Only the Next.js example has a client secret to write.
async function readBackClient(client, readBack, name, needsSecret) {
  if (readBack) {
    throwIfApiError(readBack, `Couldn't read the ${name} client back`)
  }
  const merged = mergeReadBack(client, readBack)
  const secret = needsSecret ? await revealClientSecret(merged.client_id) : undefined
  return secret ? { ...merged, client_secret: secret } : merged
}

function mergeReadBack(client, readBack) {
  const body = readBack && !readBack.statusCode ? readBack : {}
  return {
    ...client,
    ...body,
    client_secret: body.client_secret ?? client.client_secret,
  }
}

// The MFA grants the in-component step-up uses to verify the second factor.
const MFA_GRANT_TYPES = [
  "http://auth0.com/oauth/grant-type/mfa-otp",
  "http://auth0.com/oauth/grant-type/mfa-oob",
  "http://auth0.com/oauth/grant-type/mfa-recovery-code",
]
const DASHBOARD_GRANT_TYPES = ["authorization_code", "refresh_token", ...MFA_GRANT_TYPES]

// My Organization settings shared by the dashboard client and the default Organization Template.
// A template that applies to an organization is used as a whole, so it must carry these too.
const MY_ORG_CONNECTION_DELETION_BEHAVIOR = "allow_if_empty"
const MY_ORG_ALLOWED_STRATEGIES = [
  "pingfederate",
  "adfs",
  "waad",
  "google-apps",
  "okta",
  "oidc",
  "samlp",
]
const MY_ORG_THIRD_PARTY_CLIENT_ACCESS = {
  default_value: "block",
  allowed_values: ["block", "allow"],
}

/** The settings above, plus the client that invitations land on. */
function myOrgSharedSettings(invitationLandingClientId) {
  const settings = {
    connection_deletion_behavior: MY_ORG_CONNECTION_DELETION_BEHAVIOR,
    allowed_strategies: [...MY_ORG_ALLOWED_STRATEGIES],
    third_party_client_access: {
      ...MY_ORG_THIRD_PARTY_CLIENT_ACCESS,
      allowed_values: [...MY_ORG_THIRD_PARTY_CLIENT_ACCESS.allowed_values],
    },
  }
  if (invitationLandingClientId) {
    settings.invitation_landing_client_id = invitationLandingClientId
  }
  return settings
}

/**
 * Get the dashboard client name based on example type
 * Each example type gets its own dedicated client
 * @param {string} exampleType - The example type (next-rwa, react-spa-shadcn, react-spa-npm)
 * @returns {string} The client name
 */
export function getDashboardClientName(exampleType) {
  const exampleNames = {
    'next-rwa': 'Universal Components Demo (Next.js)',
    'react-spa-shadcn': 'Universal Components Demo (React SPA - shadcn)',
    'react-spa-npm': 'Universal Components Demo (React SPA - npm)',
  }
  return exampleNames[exampleType] || 'Universal Components Demo'
}

// ============================================================================
// CHECK FUNCTIONS - Determine what changes are needed
// ============================================================================

/**
 * Check if Dashboard Client needs changes
 * @param {object} featureConfig - Feature configuration { enableMyOrg, enableMyAccount }
 */
export async function checkDashboardClientChanges(
  existingClients,
  connectionProfileId,
  userAttributeProfileId,
  exampleType,
  domain,
  myOrgApiScopes,
  myAccountApiScopes,
  featureConfig = { enableMyOrg: true, enableMyAccount: true }
) {
  const clientName = getDashboardClientName(exampleType)
  const existingClient = existingClients.find(
    (c) => c.name === clientName
  )

  const desiredCallbacks = (exampleType === 'next-rwa') ? [`${APP_BASE_URL}/auth/callback`] : [APP_BASE_URL]
  const desiredLogoutUrls = [APP_BASE_URL]
  const desiredAllowedWebOrigins = (exampleType === 'next-rwa') ? [] : [APP_BASE_URL]

  if (!existingClient) {
    return createChangeItem(ChangeAction.CREATE, {
      resource: "Dashboard Client",
      name: clientName,
      connectionProfileId,
      userAttributeProfileId,
      featureConfig,
      exampleType,
    })
  }

  // Fetch full client details to get my_organization_configuration
  // (not included in the list response)
  const fullClient = await auth0ApiCall(
    "get",
    `clients/${existingClient.client_id}`
  )
  const clientToCheck = await readBackClient(existingClient, fullClient, clientName, exampleType === "next-rwa")

  // Check if updates are needed
  const missingCallbacks = desiredCallbacks.filter(
    (cb) => !clientToCheck.callbacks?.includes(cb)
  )
  const missingLogoutUrls = desiredLogoutUrls.filter(
    (url) => !clientToCheck.allowed_logout_urls?.includes(url)
  )
  const missingAllowedWebOrigins = desiredAllowedWebOrigins.filter(
    (o) => !clientToCheck.allowed_web_origins?.includes(o)
  )
  const missingGrantTypes = MFA_GRANT_TYPES.filter(
    (grantType) => !clientToCheck.grant_types?.includes(grantType)
  )
  const checkAppType = {
    wrongAppType: (exampleType === 'next-rwa' ? clientToCheck.app_type !== "regular_web" : clientToCheck.app_type !== "spa"),
    requiredAppType: (exampleType === 'next-rwa' ? "regular_web" : "spa")
  }

  // Check if my_org config needs update (only if MyOrg is enabled)
  // Keep my_organization_configuration on client even if MyOrg disabled (harmless, future-proofs)
  const myOrgConfigNeedsUpdate = featureConfig.enableMyOrg && (
    connectionProfileId === "TO_BE_CREATED" ||
    userAttributeProfileId === "TO_BE_CREATED" ||
    !clientToCheck.my_organization_configuration ||
    clientToCheck.my_organization_configuration.connection_profile_id !==
      connectionProfileId ||
    clientToCheck.my_organization_configuration.user_attribute_profile_id !==
      userAttributeProfileId ||
    clientToCheck.my_organization_configuration.invitation_landing_client_id !==
      clientToCheck.client_id ||
    !clientToCheck.my_organization_configuration.third_party_client_access ||
    clientToCheck.my_organization_configuration.third_party_client_access.default_value !== "block" ||
    JSON.stringify([...(clientToCheck.my_organization_configuration.third_party_client_access.allowed_values || [])].sort()) !==
      JSON.stringify(["allow", "block"])
  )

  // Organization settings only needed if MyOrg is enabled
  const organizationSettingsNeedUpdate = featureConfig.enableMyOrg && (
    clientToCheck.organization_require_behavior !== "post_login_prompt" ||
    clientToCheck.organization_usage !== "require"
  )

  const initiateLoginUriNeedsUpdate =
    featureConfig.enableMyOrg && !clientToCheck.initiate_login_uri

  // Check refresh token policies based on enabled features
  let refreshTokenPoliciesNeedUpdate = false

  // Check if My Org API policy exists with correct scopes (only if enabled)
  if (featureConfig.enableMyOrg && myOrgApiScopes.length > 0) {
    const hasMyOrgPolicy = clientToCheck.refresh_token?.policies?.some(
      policy => (
        policy.audience === `https://${domain}/my-org/` &&
        policy.scope?.slice().sort().toString() === myOrgApiScopes.slice().sort().toString()
      )
    )
    if (!hasMyOrgPolicy) {
      refreshTokenPoliciesNeedUpdate = true
    }
  }

  // Check if My Account API policy exists with correct scopes (only if enabled)
  if (featureConfig.enableMyAccount && myAccountApiScopes.length > 0) {
    const hasMyAccountPolicy = clientToCheck.refresh_token?.policies?.some(
      policy => (
        policy.audience === `https://${domain}/me/` &&
        policy.scope?.slice().sort().toString() === myAccountApiScopes.slice().sort().toString()
      )
    )
    if (!hasMyAccountPolicy) {
      refreshTokenPoliciesNeedUpdate = true
    }
  }

  const refreshTokenRotationNeedsUpdate =
    clientToCheck.refresh_token?.rotation_type !== "rotating"

  const refreshTokenNeedsUpdate =
    refreshTokenPoliciesNeedUpdate || refreshTokenRotationNeedsUpdate

  const needsUpdate =
    missingCallbacks.length > 0 ||
    missingLogoutUrls.length > 0 ||
    missingAllowedWebOrigins.length > 0 ||
    missingGrantTypes.length > 0 ||
    checkAppType.wrongAppType ||
    myOrgConfigNeedsUpdate ||
    organizationSettingsNeedUpdate ||
    initiateLoginUriNeedsUpdate ||
    refreshTokenNeedsUpdate

  if (needsUpdate) {
    const changes = []
    if (missingCallbacks.length > 0)
      changes.push(`Add ${missingCallbacks.length} callback(s)`)
    if (missingLogoutUrls.length > 0)
      changes.push(`Add ${missingLogoutUrls.length} logout URL(s)`)
    if (missingAllowedWebOrigins.length > 0)
      changes.push(`Add ${missingAllowedWebOrigins.length} allowed web origin(s)`)
    if (missingGrantTypes.length > 0)
      changes.push(`Add ${missingGrantTypes.length} MFA grant type(s)`)
    if (checkAppType.wrongAppType) changes.push(`Set app_type to ${checkAppType.requiredAppType}`)
    if (myOrgConfigNeedsUpdate) changes.push("Update My Org configuration")
    if (organizationSettingsNeedUpdate)
      changes.push("Update organization settings")
    if (initiateLoginUriNeedsUpdate)
      changes.push("Set Application Login URI")
    if (refreshTokenNeedsUpdate)
      changes.push("Update refresh token settings")

    return createChangeItem(ChangeAction.UPDATE, {
      resource: "Dashboard Client",
      name: clientName,
      existing: clientToCheck,
      updates: {
        missingCallbacks,
        missingLogoutUrls,
        missingAllowedWebOrigins,
        missingGrantTypes,
        checkAppType,
        myOrgConfigNeedsUpdate,
        organizationSettingsNeedUpdate,
        initiateLoginUriNeedsUpdate,
        connectionProfileId,
        userAttributeProfileId,
        refreshTokenNeedsUpdate
      },
      featureConfig,
      exampleType,
      summary: `\n     - ${changes.join("\n     - ")}`,
    })
  }

  return createChangeItem(ChangeAction.SKIP, {
    resource: "Dashboard Client",
    name: clientName,
    existing: clientToCheck,
  })
}

/**
 * Check if My Org API Client Grant needs changes
 */
export function checkMyOrgClientGrantChanges(
  clientId,
  existingGrants,
  domain,
  myOrgApiScopes
) {
  const existingGrant = existingGrants.find(
    (g) =>
      g.client_id === clientId && g.audience === `https://${domain}/my-org/`
  )

  if (!existingGrant) {
    return createChangeItem(ChangeAction.CREATE, {
      resource: "My Org API Client Grant",
      clientId,
      scopes: myOrgApiScopes,
    })
  }

  // Check if we need to add any missing scopes
  const existingScopes = existingGrant.scope || []
  const missingScopes = myOrgApiScopes.filter(
    (scope) => !existingScopes.includes(scope)
  )

  if (missingScopes.length > 0) {
    return createChangeItem(ChangeAction.UPDATE, {
      resource: "My Org API Client Grant",
      existing: existingGrant,
      updates: {
        missingScopes,
      },
      summary: `Add ${missingScopes.length} scope(s)`,
    })
  }

  return createChangeItem(ChangeAction.SKIP, {
    resource: "My Org API Client Grant",
    existing: existingGrant,
  })
}

/**
 * Check if My Account API Client Grant needs changes
 */
export function checkMyAccountClientGrantChanges(
  clientId,
  existingGrants,
  domain,
  myAccountApiScopes
) {
  const existingGrant = existingGrants.find(
    (g) =>
      g.client_id === clientId && g.audience === `https://${domain}/me/`
  )

  if (!existingGrant) {
    return createChangeItem(ChangeAction.CREATE, {
      resource: "My Account API Client Grant",
      clientId,
      scopes: myAccountApiScopes,
    })
  }

  // Check if we need to add any missing scopes
  const existingScopes = existingGrant.scope || []
  const missingScopes = myAccountApiScopes.filter(
    (scope) => !existingScopes.includes(scope)
  )

  if (missingScopes.length > 0) {
    return createChangeItem(ChangeAction.UPDATE, {
      resource: "My Account API Client Grant",
      existing: existingGrant,
      updates: {
        missingScopes,
      },
      summary: `Add ${missingScopes.length} scope(s)`,
    })
  }

  return createChangeItem(ChangeAction.SKIP, {
    resource: "My Account API Client Grant",
    existing: existingGrant,
  })
}

// ============================================================================
// APPLY FUNCTIONS - Execute changes based on cached plan
// ============================================================================

/**
 * Build refresh token policies based on feature configuration
 * @param {string} domain - The tenant domain
 * @param {object} featureConfig - Feature configuration { enableMyOrg, enableMyAccount }
 * @param {string[]} myOrgApiScopes - My Org API scopes
 * @param {string[]} myAccountApiScopes - My Account API scopes
 * @returns {object[]} Array of refresh token policies
 */
function buildRefreshTokenPolicies(domain, featureConfig, myOrgApiScopes, myAccountApiScopes) {
  const policies = []

  if (featureConfig.enableMyOrg && myOrgApiScopes.length > 0) {
    policies.push({
      audience: `https://${domain}/my-org/`,
      scope: myOrgApiScopes
    })
  }

  if (featureConfig.enableMyAccount && myAccountApiScopes.length > 0) {
    policies.push({
      audience: `https://${domain}/me/`,
      scope: myAccountApiScopes
    })
  }

  return policies
}

/**
 * Apply Dashboard Client changes
 * @param {object} featureConfig - Feature configuration { enableMyOrg, enableMyAccount }
 */
export async function applyDashboardClientChanges(
  changePlan,
  connectionProfileId,
  userAttributeProfileId,
  exampleType,
  domain,
  myOrgApiScopes,
  myAccountApiScopes,
  featureConfig = { enableMyOrg: true, enableMyAccount: true }
) {
  const clientName = getDashboardClientName(exampleType)

  if (changePlan.action === ChangeAction.SKIP) {
    const spinner = ora({
      text: `${clientName} client is up to date`,
    }).start()
    spinner.succeed()
    return changePlan.existing
  }

  // Use featureConfig from changePlan if available (for consistency)
  const effectiveFeatureConfig = changePlan.featureConfig || featureConfig

  if (changePlan.action === ChangeAction.CREATE) {
    const spinner = ora({
      text: `Creating ${clientName} client`,
    }).start()

    try {
      const desiredCallbacks = (exampleType === 'next-rwa') ? [`${APP_BASE_URL}/auth/callback`] : [APP_BASE_URL]
      const desiredLogoutUrls = [APP_BASE_URL]
      const desiredAppType = (exampleType === 'next-rwa') ? "regular_web" : "spa"
      const desiredTokenEndpointAuthMethod = (exampleType === 'next-rwa') ? "client_secret_post" : "none"
      const desiredAllowedWebOrigins = desiredAppType === 'spa' ? [APP_BASE_URL] : []

      // Build refresh token policies based on enabled features
      const refreshTokenPolicies = buildRefreshTokenPolicies(
        domain,
        effectiveFeatureConfig,
        myOrgApiScopes,
        myAccountApiScopes
      )

      // Build client data conditionally based on features
      const clientData = {
        name: clientName,
        description: "The client to facilitate login to the dashboard in the context of an organization.",
        callbacks: desiredCallbacks,
        allowed_logout_urls: desiredLogoutUrls,
        web_origins: desiredAllowedWebOrigins,
        app_type: desiredAppType,
        oidc_conformant: true,
        is_first_party: true,
        grant_types: DASHBOARD_GRANT_TYPES,
        token_endpoint_auth_method: desiredTokenEndpointAuthMethod,
        jwt_configuration: {
          alg: "RS256",
          lifetime_in_seconds: 36000,
          secret_encoded: false,
        },
        refresh_token: {
          expiration_type: "expiring",
          rotation_type: "rotating",
          token_lifetime: 31557600,
          idle_token_lifetime: 2592000,
          leeway: 0,
          infinite_token_lifetime: false,
          infinite_idle_token_lifetime: false,
          policies: refreshTokenPolicies
        }
      }

      // Add organization settings only if MyOrg is enabled
      if (effectiveFeatureConfig.enableMyOrg) {
        clientData.organization_require_behavior = "post_login_prompt"
        clientData.organization_usage = "require"
        clientData.initiate_login_uri = APP_LOGIN_URI
        clientData.my_organization_configuration = {
          connection_profile_id: connectionProfileId,
          user_attribute_profile_id: userAttributeProfileId,
          ...myOrgSharedSettings(),
        }
      }

      // prettier-ignore
      const createClientArgs = [
        "api", "post", "clients",
        "--data", JSON.stringify(clientData),
      ];

      const { stdout } = await $`auth0 ${createClientArgs}`
      const client = JSON.parse(stdout)

      // Update the client to set invitation_landing_client_id to itself (only if MyOrg is enabled)
      if (effectiveFeatureConfig.enableMyOrg) {
        await auth0ApiCall("patch", `clients/${client.client_id}`, {
          my_organization_configuration: {
            connection_profile_id: connectionProfileId,
            user_attribute_profile_id: userAttributeProfileId,
            ...myOrgSharedSettings(client.client_id),
          },
        })
      }

      // Fetch full client details including client_secret
      const { stdout: fullClientStdout } =
        await $`auth0 api get clients/${client.client_id}?fields=client_id,name,client_secret,app_type,callbacks,allowed_logout_urls,my_organization_configuration,organization_require_behavior,organization_usage,refresh_token`
      const fullClient = JSON.parse(fullClientStdout)

      const created = await readBackClient(client, fullClient, clientName, exampleType === "next-rwa")
      spinner.succeed(`Created ${clientName} client`)
      return created
    } catch (e) {
      spinner.fail(`Failed to create the ${clientName} client`)
      if (effectiveFeatureConfig.enableMyOrg) {
        spinner.fail(`Ensure your tenant supports My Organization feature.`)
      }
      throw e
    }
  }

  if (changePlan.action === ChangeAction.UPDATE) {
    const spinner = ora({
      text: `Updating ${clientName} client configuration`,
    }).start()

    try {
      const { existing, updates } = changePlan
      const updateData = {}

      if (updates.missingCallbacks.length > 0) {
        updateData.callbacks = [
          ...(existing.callbacks || []),
          ...updates.missingCallbacks,
        ]
      }

      if (updates.missingLogoutUrls.length > 0) {
        updateData.allowed_logout_urls = [
          ...(existing.allowed_logout_urls || []),
          ...updates.missingLogoutUrls,
        ]
      }

      if (updates.missingAllowedWebOrigins && updates.missingAllowedWebOrigins.length > 0) {
        updateData.web_origins = [
          ...(existing.allowed_web_origins || []),
          ...updates.missingAllowedWebOrigins,
        ]
      }

      if (updates.missingGrantTypes.length > 0) {
        updateData.grant_types = [
          ...(existing.grant_types || []),
          ...updates.missingGrantTypes,
        ]
      }

      if (updates.checkAppType.wrongAppType) {
        updateData.app_type = updates.checkAppType.requiredAppType
        updateData.token_endpoint_auth_method = (updates.checkAppType.requiredAppType === 'regular_web') ? "client_secret_post" : "none"
      }

      if (updates.organizationSettingsNeedUpdate) {
        updateData.organization_require_behavior = "post_login_prompt"
        updateData.organization_usage = "require"
      }

      if (updates.initiateLoginUriNeedsUpdate) {
        updateData.initiate_login_uri = APP_LOGIN_URI
      }

      if (updates.myOrgConfigNeedsUpdate) {
        updateData.my_organization_configuration = {
          connection_profile_id: connectionProfileId,
          user_attribute_profile_id: userAttributeProfileId,
          ...myOrgSharedSettings(existing.client_id),
        }
      }

      if (updates.refreshTokenNeedsUpdate) {
        const existingPolicies = existing.refresh_token?.policies || []
        let newPolicies = [...existingPolicies]

        // Handle My Org policy (only if enabled)
        if (effectiveFeatureConfig.enableMyOrg && myOrgApiScopes.length > 0) {
          const desiredMyOrgPolicy = {
            audience: `https://${domain}/my-org/`,
            scope: myOrgApiScopes,
          }

          const hasMyOrgPolicy = existingPolicies.some(
            (policy) =>
              policy.audience === desiredMyOrgPolicy.audience &&
              policy.scope?.slice().sort().toString() ===
                myOrgApiScopes.slice().sort().toString()
          )

          if (!hasMyOrgPolicy) {
            // Remove any existing My Org policy with wrong scopes
            newPolicies = newPolicies.filter(p => p.audience !== desiredMyOrgPolicy.audience)
            newPolicies.push(desiredMyOrgPolicy)
          }
        }

        // Handle My Account policy (only if enabled)
        if (effectiveFeatureConfig.enableMyAccount && myAccountApiScopes.length > 0) {
          const desiredMyAccountPolicy = {
            audience: `https://${domain}/me/`,
            scope: myAccountApiScopes,
          }

          const hasMyAccountPolicy = existingPolicies.some(
            (policy) =>
              policy.audience === desiredMyAccountPolicy.audience &&
              policy.scope?.slice().sort().toString() ===
                myAccountApiScopes.slice().sort().toString()
          )

          if (!hasMyAccountPolicy) {
            // Remove any existing My Account policy with wrong scopes
            newPolicies = newPolicies.filter(p => p.audience !== desiredMyAccountPolicy.audience)
            newPolicies.push(desiredMyAccountPolicy)
          }
        }

        updateData.refresh_token = {
          ...(existing.refresh_token || {}),
          rotation_type: "rotating",
          policies: newPolicies,
        }
      }

      throwIfApiError(
        await auth0ApiCall("patch", `clients/${existing.client_id}`, updateData),
        `Couldn't update the ${clientName} client (missing scope update:clients?)`
      )

      // Fetch updated client with client_secret to return
      const { stdout } =
        await $`auth0 api get clients/${existing.client_id}?fields=client_id,name,client_secret,app_type,callbacks,allowed_logout_urls,my_organization_configuration,organization_require_behavior,organization_usage`
      const updated = await readBackClient(existing, JSON.parse(stdout), clientName, exampleType === "next-rwa")
      spinner.succeed(`Updated ${clientName} client`)
      return updated
    } catch (e) {
      spinner.fail(`Failed to update ${clientName} client`)
      throw e
    }
  }
}

/**
 * Apply My Org API Client Grant changes
 */
export async function applyMyOrgClientGrantChanges(
  changePlan,
  domain,
  clientId
) {
  if (changePlan.action === ChangeAction.SKIP) {
    const spinner = ora({
      text: `My Org API Client Grant is up to date`,
    }).start()
    spinner.succeed()
    return changePlan.existing
  }

  if (changePlan.action === ChangeAction.CREATE) {
    const spinner = ora({
      text: `Creating client grant for My Org API`,
    }).start()

    try {
      // prettier-ignore
      const createClientGrantArgs = [
        "api", "post", "client-grants",
        "--data", JSON.stringify({
          client_id: clientId,
          audience: `https://${domain}/my-org/`,
          scope: changePlan.scopes,
          subject_type: "user"
        }),
      ];

      await $`auth0 ${createClientGrantArgs}`
      spinner.succeed(`Created My Org API Client Grant`)
    } catch (e) {
      spinner.fail(`Failed to create client grant for My Organization API`)
      throw e
    }
  }

  if (changePlan.action === ChangeAction.UPDATE) {
    const spinner = ora({
      text: `Adding missing scopes to My Org API Client Grant`,
    }).start()

    try {
      const { existing, updates } = changePlan
      const existingScopes = existing.scope || []
      const updatedScopes = [...existingScopes, ...updates.missingScopes]

      await auth0ApiCall("patch", `client-grants/${existing.id}`, {
        scope: updatedScopes,
      })
      spinner.succeed(
        `Updated My Org API Client Grant with ${updates.missingScopes.length} new scope(s)`
      )
      return existing
    } catch (e) {
      spinner.fail(`Failed to update My Org API Client Grant`)
      throw e
    }
  }
}

/**
 * Apply My Account API Client Grant changes
 */
export async function applyMyAccountClientGrantChanges(
  changePlan,
  domain,
  clientId
) {
  if (changePlan.action === ChangeAction.SKIP) {
    const spinner = ora({
      text: `My Account API Client Grant is up to date`,
    }).start()
    spinner.succeed()
    return changePlan.existing
  }

  if (changePlan.action === ChangeAction.CREATE) {
    const spinner = ora({
      text: `Creating client grant for My Account API`,
    }).start()

    try {
      // prettier-ignore
      const createClientGrantArgs = [
        "api", "post", "client-grants",
        "--data", JSON.stringify({
          client_id: clientId,
          audience: `https://${domain}/me/`,
          scope: changePlan.scopes,
          subject_type: "user"
        }),
      ];

      await $`auth0 ${createClientGrantArgs}`
      spinner.succeed(`Created My Account API Client Grant`)
    } catch (e) {
      spinner.fail(`Failed to create client grant for My Account API`)
      throw e
    }
  }

  if (changePlan.action === ChangeAction.UPDATE) {
    const spinner = ora({
      text: `Adding missing scopes to My Account API Client Grant`,
    }).start()

    try {
      const { existing, updates } = changePlan
      const existingScopes = existing.scope || []
      const updatedScopes = [...existingScopes, ...updates.missingScopes]

      await auth0ApiCall("patch", `client-grants/${existing.id}`, {
        scope: updatedScopes,
      })
      spinner.succeed(
        `Updated My Account API Client Grant with ${updates.missingScopes.length} new scope(s)`
      )
      return existing
    } catch (e) {
      spinner.fail(`Failed to update My Account API Client Grant`)
      throw e
    }
  }
}

// ============================================================================
// ORGANIZATION TEMPLATE - the tenant's default Organization Template
// ============================================================================
export const DEMO_ORGANIZATION_TEMPLATE_NAME = "Universal-Components-Org-Template"
// Members other than the caller block deletion; the UI shows the "has other members" error.
const DEMO_ORGANIZATION_DELETION_BEHAVIOR = "allow_if_empty"
const DEMO_ASSIGNMENT_RESTRICTIONS = {
  enforce_permission_ceiling: true,
  enforce_self_assignment_restriction: true,
}
// New domains start off, and admins may switch discovery on or off.
const DEMO_DISCOVERY_POLICY = { default_value: false, allowed_values: [true, false] }

const sameValues = (a, b) =>
  JSON.stringify([...(a ?? [])].sort()) === JSON.stringify([...(b ?? [])].sort())

/** Whether a template's use_for_organization_discovery policy matches the demo policy. */
function discoveryPolicyMatches(policy) {
  if (!policy || policy.default_value !== DEMO_DISCOVERY_POLICY.default_value) return false
  return sameValues(policy.allowed_values, DEMO_DISCOVERY_POLICY.allowed_values)
}

/**
 * The My Organization settings on a template that differ from the dashboard client's.
 * A dashboard client ID that is undefined has not been created yet, so it counts as different.
 * @returns {string[]} Names of the fields that differ
 */
function myOrgSettingsDrift(template, dashboardClientId) {
  const drift = []
  if (template.connection_deletion_behavior !== MY_ORG_CONNECTION_DELETION_BEHAVIOR) {
    drift.push("connection_deletion_behavior")
  }
  if (!template.allowed_strategies || !sameValues(template.allowed_strategies, MY_ORG_ALLOWED_STRATEGIES)) {
    drift.push("allowed_strategies")
  }
  if (!dashboardClientId || template.invitation_landing_client_id !== dashboardClientId) {
    drift.push("invitation_landing_client_id")
  }
  const access = template.third_party_client_access
  if (
    !access ||
    access.default_value !== MY_ORG_THIRD_PARTY_CLIENT_ACCESS.default_value ||
    !sameValues(access.allowed_values, MY_ORG_THIRD_PARTY_CLIENT_ACCESS.allowed_values)
  ) {
    drift.push("third_party_client_access")
  }
  return drift
}

/**
 * Read every page of the organization templates list.
 * Returns null when templates are unavailable (feature flag off or missing scope) or can't be read in full.
 */
export async function fetchOrganizationTemplates() {
  try {
    return await auth0ApiGetAll("organization-templates", "organization_templates")
  } catch {
    return null
  }
}

/**
 * IDs of the organizations a template is assigned to.
 * Returns null when they can't be read, so the caller assigns again (which is idempotent).
 * Only the first page is read, which is plenty for a demo tenant.
 */
async function fetchAssignedOrganizationIds(templateId) {
  try {
    const response = await auth0ApiCall("get", `organization-templates/${templateId}/organizations`)
    if (!response) return null
    const organizations = Array.isArray(response) ? response : response.organizations || []
    return organizations.map((org) => org.id)
  } catch {
    return null
  }
}

const isNotFound = (value) => value?.statusCode === 404 || /\b404\b/.test(value?.stderr ?? "")
const isConflict = (value) => value?.statusCode === 409 || /\b409\b/.test(value?.stderr ?? "")

/**
 * Assign the template to the organization.
 * A 409 means it is already assigned, which is success. Depending on the CLI version
 * the 409 comes back as a response body or as a thrown error, so both are handled.
 * A missing scope throws (strictScope), since the empty success response would look the same.
 * @param {string} orgId - The organization to assign the template to
 * @param {string} templateId - The template to assign
 */
async function assignTemplateToOrg(orgId, templateId) {
  let result
  try {
    result = await auth0ApiCall(
      "put",
      `organizations/${orgId}/organization-templates/${templateId}`,
      null,
      undefined,
      null,
      { quiet: true, strictScope: true }
    )
  } catch (e) {
    if (isConflict(e)) return
    throw new Error(`Could not assign it to the demo organization: ${e.stderr?.trim() || e.message}`)
  }
  if (result?.statusCode >= 400 && !isConflict(result)) {
    throw new Error(`Could not assign it to the demo organization: ${result.message || result.error}`)
  }
}

/**
 * Find the template's admin role IDs that no longer exist on the tenant.
 * IDs missing from the discovered roles are looked up, since the role list may be a single page.
 * @param {string[]|undefined} assignedRoleIds - The template's admin_roles_assignment
 * @param {string[]|undefined} knownRoleIds - IDs of the roles discovered on the tenant
 * @returns {Promise<string[]>} The IDs to drop from the template
 */
async function findDeletedRoleIds(assignedRoleIds, knownRoleIds) {
  if (!assignedRoleIds?.length || !knownRoleIds) return []

  const deleted = []
  for (const id of assignedRoleIds.filter((id) => !knownRoleIds.includes(id))) {
    try {
      if (isNotFound(await auth0ApiCall("get", `roles/${id}`, null, undefined, null, { quiet: true }))) deleted.push(id)
    } catch (e) {
      if (isNotFound(e)) deleted.push(id)
    }
  }
  return deleted
}

const assignmentRestrictionsDrift = (template) =>
  Object.entries(DEMO_ASSIGNMENT_RESTRICTIONS)
    .filter(([key, value]) => template[key] !== value)
    .map(([key]) => key)

/**
 * Describe how another default template on the tenant differs from what the demo needs.
 * It is never changed, so these are only reported.
 */
async function describeForeignDefaultIssues(template, dashboardClientId, roleIds) {
  const issues = []
  if (!template.admin_roles_assignment?.length) {
    issues.push("it assigns no admin role (creating an organization needs one)")
  } else {
    const deletedRoleIds = await findDeletedRoleIds(template.admin_roles_assignment, roleIds)
    if (deletedRoleIds.length > 0) {
      issues.push(
        `its admin roles include ${deletedRoleIds.length} deleted role(s) (${deletedRoleIds.join(", ")}), so creating an organization will fail`
      )
    }
  }
  if (template.organization_deletion_behavior !== DEMO_ORGANIZATION_DELETION_BEHAVIOR) {
    issues.push(
      `its organization_deletion_behavior is "${template.organization_deletion_behavior ?? "unset"}" rather than "${DEMO_ORGANIZATION_DELETION_BEHAVIOR}"`
    )
  }
  if (assignmentRestrictionsDrift(template).length > 0) {
    issues.push(
      "it doesn't enforce the permission ceiling and the self-assignment restriction (an admin can give themselves Super Admin)"
    )
  }
  if (!template.use_for_organization_discovery) {
    issues.push(
      "it sets no use_for_organization_discovery policy (the discovery controls stay hidden)"
    )
  } else if (!discoveryPolicyMatches(template.use_for_organization_discovery)) {
    issues.push(
      "its use_for_organization_discovery policy differs from the demo's (default false, both values allowed), so the discovery switches may be locked or start on"
    )
  }
  const drift = myOrgSettingsDrift(template, dashboardClientId)
  if (drift.length > 0) {
    issues.push(`its ${drift.join(", ")} differ from the dashboard client's`)
  }
  return issues
}

/**
 * Check if the default Organization Template needs to be created or has drifted.
 * Creating organizations from My Account (OrganizationCreate) requires a default template.
 *
 * Drift is checked on the settings the organization components rely on: the default flag, the
 * deletion behavior, the admin role, the connection and user attribute profile links, the My
 * Organization settings shared with the dashboard client (connection deletion behavior, allowed
 * strategies, invitation landing client, third-party client access), the discovery policy and the
 * demo organization's assignment. An ID that is undefined has not been created yet, so it counts as drift.
 * @param {Array|null} existingTemplates - Result of fetchOrganizationTemplates
 * @param {object} refs - IDs that should be linked: connectionProfileId, userAttributeProfileId, adminRoleId, orgId, dashboardClientId
 */
export async function checkOrganizationTemplateChanges(existingTemplates, refs) {
  const { connectionProfileId, userAttributeProfileId, adminRoleId, orgId, dashboardClientId, roleIds } =
    refs

  if (existingTemplates === null) {
    return createChangeItem(ChangeAction.SKIP, {
      resource: "Organization Template",
      name: DEMO_ORGANIZATION_TEMPLATE_NAME,
      note: true,
      reason:
        "Organization Templates are unavailable on this tenant (they must be enabled, and the bootstrap needs the read/create:organization_templates scopes)",
    })
  }

  const existing = existingTemplates.find((t) => t.name === DEMO_ORGANIZATION_TEMPLATE_NAME)

  // Never replace a default template the tenant already uses; the script only adds what's missing.
  const otherDefault = existingTemplates.find(
    (t) => t.is_default && t.name !== DEMO_ORGANIZATION_TEMPLATE_NAME
  )
  if (otherDefault && !existing?.is_default) {
    const issues = await describeForeignDefaultIssues(otherDefault, dashboardClientId, roleIds)
    return createChangeItem(ChangeAction.SKIP, {
      resource: "Organization Template",
      name: DEMO_ORGANIZATION_TEMPLATE_NAME,
      note: true,
      reason: `"${otherDefault.name}" is already the default Organization Template and was left unchanged${
        issues.length > 0 ? `, but ${issues.join(" and ")}` : ""
      }`,
    })
  }

  if (!existing) {
    return createChangeItem(ChangeAction.CREATE, {
      resource: "Organization Template",
      name: DEMO_ORGANIZATION_TEMPLATE_NAME,
    })
  }

  const updates = {}
  const changes = []

  if (!existing.is_default) {
    updates.makeDefault = true
    changes.push("Make it the default Organization Template")
  }
  if (existing.organization_deletion_behavior !== DEMO_ORGANIZATION_DELETION_BEHAVIOR) {
    updates.deletionBehavior = true
    changes.push(
      `Set organization_deletion_behavior to "${DEMO_ORGANIZATION_DELETION_BEHAVIOR}" (currently "${existing.organization_deletion_behavior ?? "unset"}")`
    )
  }
  // Creating an organization needs a template that assigns an admin role.
  const deletedRoleIds = await findDeletedRoleIds(existing.admin_roles_assignment, roleIds)
  const adminRoleMissing = !adminRoleId || !existing.admin_roles_assignment?.includes(adminRoleId)
  if (adminRoleMissing || deletedRoleIds.length > 0) {
    updates.adminRole = true
    updates.deletedRoleIds = deletedRoleIds
    if (deletedRoleIds.length > 0) {
      changes.push(`Remove ${deletedRoleIds.length} deleted role(s) from the admin roles`)
    }
    if (adminRoleMissing) changes.push("Assign the admin role")
  }
  if (!connectionProfileId || existing.connection_profile_id !== connectionProfileId) {
    updates.connectionProfile = true
    changes.push("Link the connection profile")
  }
  if (!userAttributeProfileId || existing.user_attribute_profile_id !== userAttributeProfileId) {
    updates.userAttributeProfile = true
    changes.push("Link the user attribute profile")
  }
  const myOrgDrift = myOrgSettingsDrift(existing, dashboardClientId)
  if (myOrgDrift.length > 0) {
    updates.myOrgSettings = true
    changes.push(`Set ${myOrgDrift.join(", ")} to match the dashboard client`)
  }
  const restrictionsDrift = assignmentRestrictionsDrift(existing)
  if (restrictionsDrift.length > 0) {
    updates.assignmentRestrictions = true
    changes.push(`Enforce ${restrictionsDrift.join(" and ")}`)
  }
  if (!discoveryPolicyMatches(existing.use_for_organization_discovery)) {
    updates.discovery = true
    changes.push("Set the use_for_organization_discovery policy")
  }
  const assignedOrgIds = orgId ? await fetchAssignedOrganizationIds(existing.id) : null
  if (!assignedOrgIds?.includes(orgId)) {
    updates.orgAssignment = true
    changes.push("Assign it to the demo organization")
  }

  if (changes.length === 0) {
    return createChangeItem(ChangeAction.SKIP, {
      resource: "Organization Template",
      name: DEMO_ORGANIZATION_TEMPLATE_NAME,
      existing,
    })
  }

  return createChangeItem(ChangeAction.UPDATE, {
    resource: "Organization Template",
    name: DEMO_ORGANIZATION_TEMPLATE_NAME,
    existing,
    updates: { ...updates, changes },
    summary: changes.join(", "),
  })
}

/**
 * Build the PATCH body that fixes the drift found by checkOrganizationTemplateChanges.
 */
function buildTemplatePatch(updates, existing, refs) {
  const patch = {}
  if (updates.makeDefault) patch.is_default = true
  if (updates.deletionBehavior) {
    patch.organization_deletion_behavior = DEMO_ORGANIZATION_DELETION_BEHAVIOR
  }
  if (updates.adminRole && refs.adminRoleId) {
    // Keep any roles that were added to the template by hand.
    const deleted = new Set(updates.deletedRoleIds ?? [])
    const kept = (existing.admin_roles_assignment ?? []).filter((id) => !deleted.has(id))
    patch.admin_roles_assignment = [...new Set([...kept, refs.adminRoleId])]
  }
  if (updates.connectionProfile && refs.connectionProfileId) {
    patch.connection_profile_id = refs.connectionProfileId
  }
  if (updates.userAttributeProfile && refs.userAttributeProfileId) {
    patch.user_attribute_profile_id = refs.userAttributeProfileId
  }
  if (updates.myOrgSettings) {
    Object.assign(patch, myOrgSharedSettings(refs.dashboardClientId))
  }
  if (updates.assignmentRestrictions) {
    Object.assign(patch, DEMO_ASSIGNMENT_RESTRICTIONS)
  }
  return patch
}

/**
 * Set the discovery policy in its own request, so a tenant that rejects the field still gets the
 * rest of the template. A failure only warns.
 * @returns {Promise<object|null>} The updated organization template, or null when it couldn't be set
 */
async function applyDiscoveryPolicy(templateId) {
  const spinner = ora({ text: `Setting the organization discovery policy` }).start()
  try {
    const updated = throwIfApiError(
      await auth0ApiCall("patch", `organization-templates/${templateId}`, {
        use_for_organization_discovery: DEMO_DISCOVERY_POLICY,
      }),
      "the tenant didn't accept the policy (missing scope or field)"
    )
    spinner.succeed(`Set the organization discovery policy`)
    return updated
  } catch (e) {
    spinner.warn(`Could not set the organization discovery policy: ${e.message}`)
    return null
  }
}

/**
 * Apply organization template changes and assign the template to the demo org.
 * Failures are warned about and returned, so the rest of the bootstrap still runs.
 * @param {object} changePlan - Change item from checkOrganizationTemplateChanges
 * @param {object} refs - IDs to link: connectionProfileId, userAttributeProfileId, adminRoleId, orgId, dashboardClientId
 * @returns {Promise<{template: object|null, error: string|null}>} The template, and the error when it failed
 */
export async function applyOrganizationTemplateChanges(changePlan, refs) {
  const { connectionProfileId, userAttributeProfileId, adminRoleId, orgId, dashboardClientId } = refs

  if (changePlan.action === ChangeAction.SKIP && !changePlan.existing) {
    const spinner = ora({ text: `Organization Template` }).start()
    spinner.warn(`Skipped Organization Template: ${changePlan.reason}`)
    return { template: null, error: null }
  }

  if (changePlan.action === ChangeAction.SKIP) {
    const spinner = ora({ text: `Organization Template is up to date` }).start()
    spinner.succeed()
    return { template: changePlan.existing, error: null }
  }

  const spinner = ora({ text: `Configuring default Organization Template` }).start()

  try {
    let template = changePlan.existing
    // A new template always needs the demo org assigned; an existing one only when it has drifted.
    let assignOrg = true

    if (changePlan.action === ChangeAction.CREATE) {
      template = await auth0ApiCall("post", "organization-templates", {
        name: DEMO_ORGANIZATION_TEMPLATE_NAME,
        is_default: true,
        organization_deletion_behavior: DEMO_ORGANIZATION_DELETION_BEHAVIOR,
        ...DEMO_ASSIGNMENT_RESTRICTIONS,
        connection_profile_id: connectionProfileId ?? null,
        user_attribute_profile_id: userAttributeProfileId ?? null,
        // Roles given to the user who creates an organization from My Account.
        admin_roles_assignment: adminRoleId ? [adminRoleId] : null,
        // The same My Organization settings as the dashboard client, which already exists here.
        ...myOrgSharedSettings(dashboardClientId),
      })
      throwIfApiError(template, "Missing scope create:organization_templates")
    } else if (changePlan.action === ChangeAction.UPDATE) {
      const patch = buildTemplatePatch(changePlan.updates, template, refs)
      if (Object.keys(patch).length > 0) {
        template = await auth0ApiCall("patch", `organization-templates/${template.id}`, patch)
        throwIfApiError(template, "Missing scope update:organization_templates")
      }
      assignOrg = changePlan.updates.orgAssignment
    }

    const needsDiscoveryPolicy =
      changePlan.action === ChangeAction.CREATE || changePlan.updates?.discovery
    if (needsDiscoveryPolicy) {
      // Own spinner and own failure handling, and independent of the assignment below
      spinner.stop()
      // Keep the template's own fields (such as its id) even if the response is partial
      template = { ...template, ...(await applyDiscoveryPolicy(template.id)) }
      spinner.start()
    }

    if (orgId && assignOrg) await assignTemplateToOrg(orgId, template.id)

    spinner.succeed(`Configured default Organization Template`)
    return { template, error: null }
  } catch (e) {
    spinner.warn(`Could not configure Organization Template: ${e.message}`)
    return { template: null, error: e.message }
  }
}
