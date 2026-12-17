import { $ } from "execa"
import ora from "ora"

// Timeout for each probe (10 seconds)
const PROBE_TIMEOUT = 10000

// All scopes needed for bootstrap operations
export const BOOTSTRAP_SCOPES = [
  "read:connection_profiles",
  "create:connection_profiles",
  "update:connection_profiles",
  "read:user_attribute_profiles",
  "create:user_attribute_profiles",
  "update:user_attribute_profiles",
  "read:client_grants",
  "create:client_grants",
  "update:client_grants",
  "delete:client_grants",
  "read:connections",
  "create:connections",
  "update:connections",
  "read:organization_connections",
  "create:organization_connections",
  "create:organization_members",
  "create:organization_member_roles",
  "read:clients",
  "create:clients",
  "update:clients",
  "read:client_keys",
  "read:roles",
  "create:roles",
  "update:roles",
  "read:resource_servers",
  "create:resource_servers",
  "update:resource_servers",
  "update:tenant_settings",
  "read:organization_templates",
  "create:organization_templates",
  "update:organization_templates",
  "read:organizations",
  "update:organizations",
  "read:organization_clients",
  "create:organization_clients",
  "update:organization_clients",
]

/**
 * One read request per list the bootstrap discovers, with the scope that request needs.
 * Every scope here must also be in BOOTSTRAP_SCOPES, so the printed login command fixes the failure.
 */
export const PROBES = [
  { endpoint: "clients?per_page=1", scope: "read:clients" },
  { endpoint: "roles?per_page=1", scope: "read:roles" },
  { endpoint: "connections?per_page=1", scope: "read:connections" },
  { endpoint: "resource-servers?per_page=1", scope: "read:resource_servers" },
  { endpoint: "client-grants?per_page=1", scope: "read:client_grants" },
  { endpoint: "connection-profiles?take=1", scope: "read:connection_profiles" },
  { endpoint: "user-attribute-profiles?take=1", scope: "read:user_attribute_profiles" },
  { endpoint: "organizations?per_page=1", scope: "read:organizations" },
  { endpoint: "organization-templates?take=1", scope: "read:organization_templates" },
]

/**
 * The command that logs the Auth0 CLI in with every scope the bootstrap needs
 * @param {string[]} [scopes] - Scopes to request (defaults to BOOTSTRAP_SCOPES)
 * @returns {string} The `auth0 login` command
 */
export function buildLoginCommand(scopes = BOOTSTRAP_SCOPES) {
  return `auth0 login --scopes "${scopes.join(",")}"`
}

/**
 * Whether the output of an `auth0 api get` call is a missing-scope error.
 * A 403 for another reason, such as a feature that isn't enabled, is not one.
 * Older CLI versions exit successfully and print the error body, so stdout is checked too.
 * @param {{stdout?: string, stderr?: string}} output - Output of the call
 * @returns {boolean} True if the call failed because the session lacks a scope
 */
export function isInsufficientScope({ stdout, stderr } = {}) {
  const errorText = stderr?.toLowerCase() || ""
  if (errorText.includes("lacks scope") || errorText.includes("insufficient_scope")) {
    return true
  }

  try {
    const body = JSON.parse(stdout)
    return (
      body?.errorCode === "insufficient_scope" ||
      (body?.statusCode === 403 && /insufficient scope/i.test(body?.message || ""))
    )
  } catch {
    return false
  }
}

/**
 * Run one probe through the Auth0 CLI. Never throws; failures come back in the output.
 * @param {{endpoint: string}} probe - The probe to run
 * @returns {Promise<{stdout: string, stderr: string}>} Output of the call
 */
async function runProbe({ endpoint }) {
  const { stdout, stderr } = await $({ timeout: PROBE_TIMEOUT, reject: false })`auth0 api get ${endpoint} --no-input`
  return { stdout, stderr }
}

/**
 * The probes that fail because the CLI session lacks their scope
 * @param {(probe: object) => Promise<{stdout: string, stderr: string}>} [run] - Runs one probe
 * @returns {Promise<Array<{endpoint: string, scope: string}>>} The failed probes
 */
export async function findInsufficientScopeProbes(run = runProbe) {
  const results = await Promise.all(PROBES.map(async (probe) => ({ probe, output: await run(probe) })))
  return results.filter(({ output }) => isInsufficientScope(output)).map(({ probe }) => probe)
}

/**
 * Stop the bootstrap before anything is changed when the CLI session lacks a scope it needs,
 * and print the login command that fixes it
 * @param {object} [options] - Injection points for tests
 * @param {(probe: object) => Promise<{stdout: string, stderr: string}>} [options.run] - Runs one probe
 * @param {(code: number) => never} [options.exit] - Ends the process
 * @param {(line: string) => void} [options.log] - Prints an error line
 * @returns {Promise<void>}
 */
export async function preflightCliScopes({
  run = runProbe,
  exit = process.exit,
  log = console.error,
} = {}) {
  const spinner = ora({ text: "Checking Auth0 CLI scopes" }).start()
  const failed = await findInsufficientScopeProbes(run)

  if (failed.length === 0) {
    spinner.succeed("Auth0 CLI has the scopes the bootstrap needs")
    return
  }

  spinner.fail("Auth0 CLI session is missing required scopes")
  log("\n❌ The bootstrap can't read these resources with the current Auth0 CLI login:")
  for (const { endpoint, scope } of failed) {
    log(`   - ${endpoint.split("?")[0]} (needs ${scope})`)
  }
  log("\n   Nothing was changed. Log in again with all the scopes the bootstrap needs, then run it again:\n")
  log(`   ${buildLoginCommand()}\n`)
  log("   If you logged in with client credentials, grant these scopes to that application instead.\n")
  exit(1)
}
