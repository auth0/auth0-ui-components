import { $ } from "execa"
import ora from "ora"

import { auth0ApiCall } from "./auth0-api.mjs"

// Timeout for CLI commands (30 seconds)
const CLI_TIMEOUT = 30000
import { createChangePlan, ChangeAction, createChangeItem } from "./change-plan.mjs"
import {
  checkDashboardClientChanges,
  checkMyOrgClientGrantChanges,
  checkMyAccountClientGrantChanges,
  checkOrganizationTemplateChanges,
  fetchOrganizationTemplates,
} from "./clients.mjs"
import {
  addConnectionClients,
  checkConnectionProfileChanges,
  DEFAULT_CONNECTION_NAME,
  checkDatabaseConnectionChanges,
} from "./connections.mjs"
import { checkUserAttributeProfileChanges } from "./profiles.mjs"
import {
  checkMyOrgResourceServerChanges,
  checkMyAccountResourceServerChanges,
  MYORG_API_SCOPES,
  getAvailableMyAccountScopes,
} from "./resource-servers.mjs"
import { checkAdminRoleChanges } from "./roles.mjs"
import { checkOrgChanges, checkOrgClientAccessChanges } from "./orgs.mjs"
import { checkOrgMembers } from "./members.mjs"
import {
  checkPromptSettingsChanges,
  checkTenantSettingsChanges,
} from "./tenant-config.mjs"

export const DEMO_ORG_NAME = "demo-org"

/**
 * Get existing resources from tenant
 */
export async function discoverExistingResources() {
  const spinner = ora({
    text: `Discovering existing resources in tenant`,
  }).start()

  try {
    const resources = {
      clients: [],
      roles: [],
      connections: [],
      resourceServers: [],
      clientGrants: [],
      connectionProfiles: [],
      userAttributeProfiles: [],
      orgs: [],
      orgMembers: [],
    }

    // Get clients
    const { stdout: clientsStdout } = await $({ timeout: CLI_TIMEOUT })`auth0 apps list --json --no-input`
    resources.clients = JSON.parse(clientsStdout) || []

    // Get roles
    const { stdout: rolesStdout } = await $({ timeout: CLI_TIMEOUT })`auth0 roles list --json --no-input`
    resources.roles = JSON.parse(rolesStdout) || []

    // Get connections
    const { stdout: connectionsStdout } = await $({ timeout: CLI_TIMEOUT })`auth0 api get connections -q name=${DEFAULT_CONNECTION_NAME} --no-input`
    const connections = JSON.parse(connectionsStdout)
    if (!Array.isArray(connections)) {
      throw new Error(connections?.message || "Failed to read the database connection")
    }
    resources.connections = await addConnectionClients(connections)

    // Get resource servers
    const { stdout: rsStdout } = await $({ timeout: CLI_TIMEOUT })`auth0 apis list --json --no-input`
    resources.resourceServers = JSON.parse(rsStdout) || []

    // Get client grants
    const { stdout: grantsStdout } = await $({ timeout: CLI_TIMEOUT })`auth0 api get client-grants --no-input`
    resources.clientGrants = JSON.parse(grantsStdout) || []

    // Get connection profiles (using generic API)
    const connectionProfiles = await auth0ApiCall("get", "connection-profiles")
    resources.connectionProfiles = connectionProfiles?.connection_profiles || []

    // Get user attribute profiles (using generic API)
    const userAttributeProfiles = await auth0ApiCall(
      "get",
      "user-attribute-profiles"
    )
    resources.userAttributeProfiles =
      userAttributeProfiles?.user_attribute_profiles || []

    // Get Orgs
    const { stdout: orgsStdout } = await $({ timeout: CLI_TIMEOUT })`auth0 orgs list --json --no-input`
    resources.orgs = JSON.parse(orgsStdout) || []

    // Get Organization Templates (null when the feature or scope is unavailable)
    resources.organizationTemplates = await fetchOrganizationTemplates()

    // Get Org Members (if Demo Org exists)
    const demoOrg = resources.orgs.find((o) => o.name === DEMO_ORG_NAME)
    if (demoOrg) {
      const { stdout: membersStdout } = await $({ timeout: CLI_TIMEOUT })`auth0 orgs members list ${demoOrg.id} --json --no-input`
      resources.orgMembers = JSON.parse(membersStdout) || []
    } else {
      resources.orgMembers = []
    }
    spinner.stop()
    if (resources.orgMembers && resources.orgMembers.length > 0) {
      console.log("")
      console.log("Following org members can be used for testing:");
      resources.orgMembers.forEach((member) => {
        const email = member.email || "unknown email";
        console.log("- ",email);
      });
      console.log("");
    } else {
      console.log("Found no org members");
    }

    spinner.succeed("Resource discovery complete")
    return resources
  } catch (e) {
    // Handle timeout errors with a helpful message
    if (e.timedOut) {
      spinner.fail("Resource discovery timed out")
      console.error("\n❌ The Auth0 CLI is not responding.")
      console.error("   This usually means your session has expired.")
      console.error("   Please run 'auth0 login' and try again.\n")
      process.exit(1)
    }
    spinner.fail("Failed to discover existing resources")
    console.error(e)
    process.exit(1)
  }
}

/**
 * Check all resources and build comprehensive change plan
 * @param {object} resources - Discovered resources from the tenant
 * @param {string} domain - The tenant domain
 * @param {string} exampleType - The example type (next-rwa, react-spa-shadcn, react-spa-npm)
 * @param {object} featureConfig - Feature configuration { enableMyOrg, enableMyAccount }
 */
export async function buildChangePlan(resources, domain, exampleType, featureConfig) {
  const spinner = ora({
    text: `Analyzing required changes`,
  }).start()

  try {
    const plan = createChangePlan(featureConfig)

    // Get available My Account API scopes from the tenant (only if MyAccount enabled)
    const myAccountApiScopes = featureConfig.enableMyAccount
      ? getAvailableMyAccountScopes(resources.resourceServers, domain)
      : []
    // Store scopes in plan for later use during apply phase
    plan.myAccountApiScopes = myAccountApiScopes

    // Profiles (needed first for Dashboard Client) - always check, needed for client setup
    plan.connectionProfile = checkConnectionProfileChanges(
      resources.connectionProfiles
    )
    plan.userAttributeProfile = checkUserAttributeProfileChanges(
      resources.userAttributeProfiles
    )

    // Get profile IDs (either existing or will be created)
    const connectionProfileId =
      plan.connectionProfile.existing?.id || "TO_BE_CREATED"
    const userAttributeProfileId =
      plan.userAttributeProfile.existing?.id || "TO_BE_CREATED"

    // Clients (with feature config for conditional refresh token policies)
    plan.clients.dashboard = await checkDashboardClientChanges(
      resources.clients,
      connectionProfileId,
      userAttributeProfileId,
      exampleType,
      domain,
      featureConfig.enableMyOrg ? MYORG_API_SCOPES : [],
      myAccountApiScopes,
      featureConfig
    )

    // Get client IDs (either existing or will be created)
    const dashboardClientId =
      plan.clients.dashboard.existing?.client_id || "TO_BE_CREATED"

    // Resource Servers - conditionally check based on feature config
    if (featureConfig.enableMyOrg) {
      plan.resourceServer = checkMyOrgResourceServerChanges(
        resources.resourceServers,
        domain
      )
    } else {
      plan.resourceServer = createChangeItem(ChangeAction.SKIP, {
        resource: "My Organization API",
        reason: "Organization Management feature disabled",
      })
    }

    if (featureConfig.enableMyAccount) {
      plan.myAccountResourceServer = checkMyAccountResourceServerChanges(
        resources.resourceServers,
        domain
      )
    } else {
      plan.myAccountResourceServer = createChangeItem(ChangeAction.SKIP, {
        resource: "My Account API",
        reason: "User Self-Service feature disabled",
      })
    }

    // My Org Client Grant (Dashboard to My Org API) - only if MyOrg enabled
    if (featureConfig.enableMyOrg) {
      plan.clientGrants.myOrg = checkMyOrgClientGrantChanges(
        dashboardClientId,
        resources.clientGrants,
        domain,
        MYORG_API_SCOPES
      )
    } else {
      plan.clientGrants.myOrg = createChangeItem(ChangeAction.SKIP, {
        resource: "My Org API Client Grant",
        reason: "Organization Management feature disabled",
      })
    }

    // My Account Client Grant (Dashboard to My Account API) - only if MyAccount enabled
    if (featureConfig.enableMyAccount) {
      plan.clientGrants.myAccount = checkMyAccountClientGrantChanges(
        dashboardClientId,
        resources.clientGrants,
        domain,
        myAccountApiScopes
      )
    } else {
      plan.clientGrants.myAccount = createChangeItem(ChangeAction.SKIP, {
        resource: "My Account API Client Grant",
        reason: "User Self-Service feature disabled",
      })
    }

    // Connection - always needed for user authentication
    plan.connection = checkDatabaseConnectionChanges(
      resources.connections,
      dashboardClientId,
    )

    // Roles (admin role is MyOrg-specific) - only if MyOrg enabled
    if (featureConfig.enableMyOrg) {
      plan.roles.admin = await checkAdminRoleChanges(
        resources.roles,
        domain,
        MYORG_API_SCOPES
      )
    } else {
      plan.roles.admin = createChangeItem(ChangeAction.SKIP, {
        resource: "Admin Role",
        name: "admin",
        reason: "Organization Management feature disabled",
      })
    }

    // Orgs - only if MyOrg enabled
    if (featureConfig.enableMyOrg) {
      plan.orgs = await checkOrgChanges(
        resources.orgs,
        resources.connections,
      )
    } else {
      plan.orgs = createChangeItem(ChangeAction.SKIP, {
        resource: "Org",
        name: "Demo Org",
        reason: "Organization Management feature disabled",
      })
    }

    // Org Application access - only if MyOrg enabled
    plan.orgClientAccess = featureConfig.enableMyOrg
      ? await checkOrgClientAccessChanges(resources.orgs, plan.clients.dashboard)
      : createChangeItem(ChangeAction.SKIP, {
          resource: "Org Application",
          name: "Demo Org",
          reason: "Organization Management feature disabled",
        })

    // Org Members - only if MyOrg enabled
    if (featureConfig.enableMyOrg) {
      spinner.stop('Analyzing required changes for Org Members');
      plan.orgMembers = await checkOrgMembers(
        resources.orgs,
        resources.orgMembers,
      )
      spinner.start();
    } else {
      plan.orgMembers = createChangeItem(ChangeAction.SKIP, {
        resource: "Org Member",
        name: "Demo Org",
        reason: "Organization Management feature disabled",
      })
    }

    // Default Organization Template - needed to create organizations from My Account
    // IDs are undefined for resources this run will create
    plan.organizationTemplate = featureConfig.enableMyOrg
      ? await checkOrganizationTemplateChanges(resources.organizationTemplates, {
          connectionProfileId: plan.connectionProfile.existing?.id,
          userAttributeProfileId: plan.userAttributeProfile.existing?.id,
          adminRoleId: plan.roles.admin.existing?.id,
          orgId: plan.orgs.existing?.id,
          dashboardClientId: plan.clients.dashboard.existing?.client_id,
          roleIds: resources.roles.map((role) => role.id),
        })
      : createChangeItem(ChangeAction.SKIP, {
          resource: "Organization Template",
          name: "Default",
          reason: "Organization Management feature disabled",
        })

    // Tenant Configuration (these make API calls to check current state)
    plan.tenantConfig.settings = await checkTenantSettingsChanges()
    plan.tenantConfig.prompts = await checkPromptSettingsChanges()

    spinner.succeed("Change analysis complete")
    return plan
  } catch (e) {
    spinner.fail("Failed to analyze changes")
    console.error(e)
    throw e
  }
}

/**
 * Display the comprehensive change plan to the user
 */
export function displayChangePlan(plan) {
  const creates = []
  const updates = []
  const skips = []
  const featureSkips = []
  const notes = []

  // Helper to categorize changes
  function categorize(item) {
    if (!item) return
    if (item.action === "create") {
      const nameStr = item.name ? ` (${item.name})` : ""
      const summaryStr = item.summary ? `: ${item.summary}` : ""
      creates.push(`${item.resource}${nameStr}${summaryStr}`)
    } else if (item.action === "update") {
      const nameStr = item.name ? ` (${item.name})` : ""
      const summaryStr = item.summary ? `: ${item.summary}` : ""
      updates.push(`${item.resource}${nameStr}${summaryStr}`)
    } else if (item.action === "skip") {
      // Notes are things the user should read even when nothing else changes
      if (item.note) {
        notes.push(`${item.resource}${item.name ? ` (${item.name})` : ""}: ${item.reason}`)
      } else if (item.reason) {
        // Distinguish between feature-disabled skips and already-configured skips
        featureSkips.push(`${item.resource}${item.name ? ` (${item.name})` : ""}: ${item.reason}`)
      } else {
        skips.push(`${item.resource}${item.name ? ` (${item.name})` : ""}`)
      }
    }
  }

  // Categorize all plan items
  categorize(plan.clients.dashboard)
  categorize(plan.clientGrants.myOrg)
  categorize(plan.clientGrants.myAccount)
  categorize(plan.connection)
  categorize(plan.connectionProfile)
  categorize(plan.userAttributeProfile)
  categorize(plan.resourceServer)
  categorize(plan.myAccountResourceServer)
  categorize(plan.roles.admin)
  categorize(plan.roles.member)
  categorize(plan.orgs)
  categorize(plan.orgClientAccess)
  categorize(plan.orgMembers)
  categorize(plan.organizationTemplate)
  categorize(plan.tenantConfig.settings)
  categorize(plan.tenantConfig.prompts)

  // Display feature configuration
  console.log("\n" + "=".repeat(80))
  console.log("BOOTSTRAP PLAN")
  console.log("=".repeat(80))

  // Show enabled features
  if (plan.features) {
    console.log("\n🎯 Features to configure:")
    if (plan.features.enableMyOrg) {
      console.log("   • Organization Management (My Organization API)")
    }
    if (plan.features.enableMyAccount) {
      console.log("   • User Self-Service (My Account API)")
    }
  }

  const printNotes = () => {
    if (notes.length > 0) {
      console.log("\nℹ️  Notes:")
      notes.forEach((item) => console.log(`   • ${item}`))
    }
  }

  // Check if there are no changes needed
  if (creates.length === 0 && updates.length === 0) {
    console.log(
      "\n✅ No changes needed! All resources are already configured correctly."
    )
    printNotes()
    console.log("\n" + "=".repeat(80))
    console.log("")
    return
  }

  if (creates.length > 0) {
    console.log("\n📝 Resources to CREATE:")
    creates.forEach((item) => console.log(`   • ${item}`))
  }

  if (updates.length > 0) {
    console.log("\n🔄 Resources to UPDATE:")
    updates.forEach((item) => console.log(`   • ${item}`))
  }

  if (skips.length > 0) {
    console.log("\n✓ Resources already up to date:")
    skips.forEach((item) => console.log(`   • ${item}`))
  }

  if (featureSkips.length > 0) {
    console.log("\n⏭️  Resources skipped (feature not selected):")
    featureSkips.forEach((item) => console.log(`   • ${item}`))
  }

  printNotes()

  console.log("\n" + "=".repeat(80))

  // Show detailed breakdown if there are updates
  if (updates.length > 0) {
    console.log("\nDetailed Changes:")
    console.log("-".repeat(80))

    const showDetails = (item, label) => {
      if (!item || item.action !== "update") return

      let hasDetails = false

      if (item.updates) {
        // Dashboard Client
        if (item.updates.missingCallbacks?.length > 0) {
          if (!hasDetails) {
            console.log(`\n${label}:`)
            hasDetails = true
          }
          console.log(
            `  • Add callback URLs: ${item.updates.missingCallbacks.join(", ")}`
          )
        }
        if (item.updates.missingLogoutUrls?.length > 0) {
          if (!hasDetails) {
            console.log(`\n${label}:`)
            hasDetails = true
          }
          console.log(
            `  • Add logout URLs: ${item.updates.missingLogoutUrls.join(", ")}`
          )
        }
        if (item?.updates?.checkAppType?.wrongAppType) {
          if (!hasDetails) {
            console.log(`\n${label}:`)
            hasDetails = true
          }
          console.log(`  • Set app_type to: ${item.updates?.checkAppType?.requiredAppType}`)
        }
        if (item.updates.myOrgConfigNeedsUpdate) {
          if (!hasDetails) {
            console.log(`\n${label}:`)
            hasDetails = true
          }
          // Show what specifically needs updating in my_org_configuration
          const details = []
          if (item.updates.connectionProfileId === "TO_BE_CREATED") {
            details.push("set connection_profile_id (will be created)")
          } else if (item.updates.connectionProfileId) {
            details.push(
              `update connection_profile_id to ${item.updates.connectionProfileId}`
            )
          }
          if (item.updates.userAttributeProfileId === "TO_BE_CREATED") {
            details.push("set user_attribute_profile_id (will be created)")
          } else if (item.updates.userAttributeProfileId) {
            details.push(
              `update user_attribute_profile_id to ${item.updates.userAttributeProfileId}`
            )
          }
          if (details.length > 0) {
            console.log(
              `  • Update My Org configuration: ${details.join(", ")}`
            )
          } else {
            console.log(`  • Update My Org configuration`)
          }
        }
        if (item.updates.organizationSettingsNeedUpdate) {
          if (!hasDetails) {
            console.log(`\n${label}:`)
            hasDetails = true
          }
          console.log(
            `  • Update organization settings (organization_usage: require, organization_require_behavior: post_login_prompt)`
          )
        }

        // Client Grants
        if (item.updates.missingScopes?.length > 0) {
          if (!hasDetails) {
            console.log(`\n${label}:`)
            hasDetails = true
          }
          console.log(
            `  • Add scopes: ${item.updates.missingScopes.join(", ")}`
          )
        }

        // Roles
        if (item.updates.missingPermissions?.length > 0) {
          if (!hasDetails) {
            console.log(`\n${label}:`)
            hasDetails = true
          }
          console.log(
            `  • Add permissions: ${item.updates.missingPermissions.join(", ")}`
          )
        }

        // Connection
        if (item.updates.missingEnabledClients?.length > 0) {
          if (!hasDetails) {
            console.log(`\n${label}:`)
            hasDetails = true
          }
          console.log(
            `  • Enable for ${item.updates.missingEnabledClients.length} additional client(s)`
          )
        }

        // Connection Profile
        if (item.updates.changes?.length > 0) {
          if (!hasDetails) {
            console.log(`\n${label}:`)
            hasDetails = true
          }
          item.updates.changes.forEach((change) => console.log(`  • ${change}`))
        }
      }
    }

    showDetails(plan.clients.management, "Management Client")
    showDetails(plan.clients.dashboard, "Dashboard Client")
    showDetails(plan.clientGrants.management, "Management API Client Grant")
    showDetails(plan.clientGrants.myOrg, "My Org API Client Grant")
    showDetails(plan.clientGrants.myAccount, "My Account API Client Grant")
    showDetails(plan.connection, "Database Connection")
    showDetails(plan.connectionProfile, "Connection Profile")
    showDetails(plan.resourceServer, "My Organization API")
    showDetails(plan.myAccountResourceServer, "My Account API")
    showDetails(plan.roles.admin, "Admin Role")
    showDetails(plan.roles.member, "Member Role")
    showDetails(plan.orgs, "Organization")
    showDetails(plan.orgClientAccess, "Organization Application")
    showDetails(plan.orgMembers, "Organization Members")
    showDetails(plan.organizationTemplate, "Organization Template")
    console.log("\n" + "=".repeat(80))
  }

  console.log("")
}
