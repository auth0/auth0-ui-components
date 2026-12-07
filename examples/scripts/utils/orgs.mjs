import { $ } from "execa"
import ora from "ora"

import { auth0ApiCall, auth0ApiGetAll, throwIfApiError } from "./auth0-api.mjs"
import { ChangeAction, createChangeItem } from "./change-plan.mjs"

// Constants
export const DEMO_ORG_NAME = "demo-org"
export const DEFAULT_CONNECTION_NAME = "Universal-Components-Demo"

// ============================================================================
// CHECK FUNCTIONS - Determine what changes are needed
// ============================================================================

/**
 * Check if an org has to be created or updated
 */
export async function checkOrgChanges(
  existingOrgs,
  existingConnections,
) {
  const existingOrg = existingOrgs.find((r) => r.name === DEMO_ORG_NAME)
  const connection = existingConnections.find(
    (c) => c.name === DEFAULT_CONNECTION_NAME
  )
  const connectionId = connection ? connection.id : null

  if (!existingOrg) {
    return createChangeItem(ChangeAction.CREATE, {
      resource: "Org",
      name: "Demo Org",
    })
  }

  // if connection doesnt exist as yet but org does, we need to add the connection to the org
  if (!connectionId) {
    return createChangeItem(ChangeAction.UPDATE, {
      resource: "Org",
      name: "Demo Org",
      existing: existingOrg,
      updates: {
        addConnection: true,
      },
      summary: `Connection "${DEFAULT_CONNECTION_NAME}" not found to add to Org`,
    })
  }

  // Check if connection is already enabled for org
  const result = await auth0ApiCall(
    "get",
    `organizations/${existingOrg.id}/enabled_connections/${connectionId}`
  )

  if (!result || !result.connection || result.length === 0) {
    return createChangeItem(ChangeAction.UPDATE, {
      resource: "Org",
      name: "Demo Org",
      existing: existingOrg,
      updates: {
        addConnection: true,
      },
      summary: "Add connection to Organization",
    })
  }

  return createChangeItem(ChangeAction.SKIP, {
    resource: "Org",
    name: "Demo Org",
    existing: existingOrg,
  })
}

const ORG_APPLICATIONS_UNREADABLE =
  "The Org's applications couldn't be read, so the client may need to be added to them (the Auth0 CLI login needs the read:organization_clients scope)"

/**
 * Whether an org's members can log in through the client. An org with app entitlement active
 * only accepts logins through the clients added to it; anything else fails with
 * "user does not belong to any organization".
 * Throws when the org can't be read.
 * @returns {Promise<{ entitlementActive: boolean, associated: boolean, hasAccess: boolean }|null>} null when the org's applications can't be read
 */
async function readOrgClientAccess(orgId, clientId) {
  const org = throwIfApiError(
    await auth0ApiCall("get", `organizations/${orgId}`),
    "Couldn't read the demo Org"
  )
  if (!org.is_app_entitlement_active) {
    return { entitlementActive: false, associated: false, hasAccess: true }
  }

  const entries = await auth0ApiGetAll(`organizations/${orgId}/clients`, "clients")
  if (!entries) return null

  const entry = clientId ? entries.find((e) => e.client_id === clientId) : undefined
  return {
    entitlementActive: true,
    associated: Boolean(entry),
    hasAccess: Boolean(entry?.use_for_member_access),
  }
}

/**
 * Check if the dashboard client has to be added to the org's applications
 */
export async function checkOrgClientAccessChanges(existingOrgs, dashboardClient) {
  const resource = "Org Application"
  const existingOrg = existingOrgs.find((r) => r.name === DEMO_ORG_NAME)

  if (!existingOrg) {
    return createChangeItem(ChangeAction.SKIP, { resource, name: "Demo Org" })
  }

  const access = await readOrgClientAccess(
    existingOrg.id,
    dashboardClient?.existing?.client_id
  )

  if (!access) {
    return createChangeItem(ChangeAction.SKIP, {
      resource,
      name: "Demo Org",
      reason: ORG_APPLICATIONS_UNREADABLE,
    })
  }

  if (!access.entitlementActive || access.hasAccess) {
    return createChangeItem(ChangeAction.SKIP, { resource, name: "Demo Org" })
  }

  return createChangeItem(ChangeAction.UPDATE, {
    resource,
    name: "Demo Org",
    summary: "Add the dashboard client to the Org's applications for member login",
  })
}

// ============================================================================
// APPLY FUNCTIONS - Execute changes based on cached plan
// ============================================================================

/**
 * Apply Orgs changes
 */
export async function applyOrgsChanges(changePlan, connection) {
  if (changePlan.action === ChangeAction.SKIP) {
    const spinner = ora({
      text: `Organization is up to date`,
    }).start()
    spinner.succeed()
    return changePlan.existing
  }

  if (changePlan.action === ChangeAction.CREATE) {
    const spinner = ora({
      text: `Creating Organization`,
    }).start()

    try {
      // prettier-ignore
      const createOrgArgs = [
        "orgs", "create",
        "--name", DEMO_ORG_NAME,
        "--display", "Universal Components Demo Org",
        "--json", "--no-input",
      ];

      const { stdout } = await $`auth0 ${createOrgArgs}`
      const org = JSON.parse(stdout)

      // Set up connection for org
      const result = await auth0ApiCall(
        "post",
        `organizations/${org.id}/enabled_connections`,
        {
          "connection_id": connection,
          "assign_membership_on_login": false,
          "is_signup_enabled": false,
        }
      )

      throwIfApiError(result, "Failed to set up connection for Org")

      spinner.succeed(`Created demo Org`)

      return org
    } catch (e) {
      spinner.fail(`Failed to create demo Org`)
      throw e
    }
  }

  if (changePlan.action === ChangeAction.UPDATE) {
    const spinner = ora({
      text: `Updating Organization configuration`,
    }).start()

    try {
      const { existing, updates } = changePlan

      if (updates.addConnection) {
        const result = await auth0ApiCall(
          "post",
          `organizations/${existing.id}/enabled_connections`,
          {
            "connection_id": connection,
            "assign_membership_on_login": false,
            "is_signup_enabled": false,
          }
        )
        throwIfApiError(result, "Failed to add connection to Org")
      }

      spinner.succeed("Updated Organization configuration")
      return existing
    } catch (e) {
      spinner.fail(`Failed to update Organization configuration`)
      throw e
    }
  }
}

/**
 * Add the dashboard client to the org's applications when the org has app entitlement active.
 * Reads the org's current state, so it is safe for an org created in this run.
 */
export async function applyOrgClientAccessChanges(orgId, clientId) {
  const access = await readOrgClientAccess(orgId, clientId)
  if (!access) {
    ora().warn(`Skipped adding the client to the Organization's applications: ${ORG_APPLICATIONS_UNREADABLE}`)
    return
  }
  if (!access.entitlementActive || access.hasAccess) return

  const spinner = ora({
    text: `Adding the client to the Organization's applications`,
  }).start()

  try {
    // An existing association can't be added again (409), so it is updated instead
    const result = access.associated
      ? await auth0ApiCall("patch", `organizations/${orgId}/clients/${clientId}`, {
          use_for_member_access: true,
        })
      : await auth0ApiCall("post", `organizations/${orgId}/clients`, {
          clients: [{ client_id: clientId, use_for_member_access: true }],
        })
    throwIfApiError(result, "Failed to add the client to the Org's applications")
    spinner.succeed("Added the client to the Organization's applications")
  } catch (e) {
    spinner.fail("Failed to add the client to the Organization's applications")
    throw e
  }
}
