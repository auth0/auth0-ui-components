import { $ } from "execa"

import { isInsufficientScope } from "./scope-check.mjs"

// Default timeout for API calls (30 seconds)
const DEFAULT_API_TIMEOUT = 30000

/**
 * Check if an error indicates an authentication/authorization issue
 * @param {Error} e - The error to check
 * @returns {boolean} True if it's an auth error
 */
function isAuthError(e) {
  const stderr = e.stderr?.toLowerCase() || ""
  const message = e.message?.toLowerCase() || ""

  // Check for clear authentication failures
  if (stderr.includes("unauthorized") || stderr.includes("401")) {
    return true
  }

  // Check for token expiration messages
  if (stderr.includes("token") && (stderr.includes("expired") || stderr.includes("invalid"))) {
    return true
  }

  // Check for "please login" type messages (but not "during login" which is scope advice)
  if (stderr.includes("please login") || stderr.includes("not logged in")) {
    return true
  }

  return false
}

/**
 * Make a generic API call using auth0 CLI
 * @param {string} method - HTTP method (get, post, patch, delete)
 * @param {string} endpoint - API endpoint
 * @param {object} data - Optional data payload
 * @param {number} timeout - Optional timeout in ms (default 30s)
 * @param {object} query - Optional query parameters, sent as -q key=value
 * @param {object} options - Optional behavior flags
 * @param {boolean} options.quiet - Skip the warning when the call fails (the caller handles it)
 * @param {boolean} options.strictScope - Throw on a missing scope instead of returning null,
 *   for calls whose empty success response would otherwise look the same as a denied one
 */
export async function auth0ApiCall(
  method,
  endpoint,
  data = null,
  timeout = DEFAULT_API_TIMEOUT,
  query = null,
  { quiet = false, strictScope = false } = {}
) {
  const args = ["api", method, endpoint, "--no-input"]

  if (data) {
    args.push("--data", JSON.stringify(data))
  }

  for (const [key, value] of Object.entries(query ?? {})) {
    args.push("-q", `${key}=${value}`)
  }

  try {
    const { stdout } = await $({ timeout })`auth0 ${args}`
    return stdout ? JSON.parse(stdout) : null
  } catch (e) {
    // Check if it's a timeout error
    if (e.timedOut) {
      throw new Error(`API call timed out after ${timeout}ms. Your Auth0 session may have expired.`)
    }
    // Check for authentication errors
    if (isAuthError(e)) {
      throw new Error(`Authentication failed. Your Auth0 session may have expired.`)
    }
    // For scope errors, return null gracefully (the feature may not be available)
    if (e.stderr?.includes("lacks scope") || e.stderr?.includes("insufficient_scope")) {
      if (strictScope) throw e
      console.warn(`⚠️  Warning: Missing required scope for ${endpoint}. Some features may not be available.`)
      return null
    }
    // quiet: the caller expects this call to fail and handles the error itself
    if (!quiet) console.warn(`⚠️  Warning: API Call failed: ${e.message}`)
    throw e
  }
}

// Stops a list that keeps returning a cursor from being read forever
const MAX_PAGES = 100

/**
 * GET a list the API returns a page at a time, following the `next` cursor until every page is read
 * @param {string} endpoint - API endpoint
 * @param {string} listKey - Property of each response that holds the items
 * @param {object} query - Optional query parameters sent with every page, such as { take: 100 }
 * @returns {Promise<Array|null>} All items, or null when they can't be read in full (e.g. missing scope or an API error)
 */
export async function auth0ApiGetAll(endpoint, listKey, query = null) {
  const items = []
  let from = null

  for (let page = 0; page < MAX_PAGES; page++) {
    const response = await auth0ApiCall("get", endpoint, null, undefined, from ? { ...query, from } : query)
    if (!response || response.statusCode >= 400) return null
    if (Array.isArray(response)) return [...items, ...response]

    items.push(...(response[listKey] || []))
    if (!response.next) return items
    from = response.next
  }
  return null
}

/**
 * Older Auth0 CLI versions exit successfully while printing the API's error body, so an error
 * can come back from auth0ApiCall as a normal response. Throws for a missing or error response.
 * @param {object|null} response - Result of auth0ApiCall
 * @param {string} fallbackMessage - Message used when the response has none
 * @returns {object} The response, when it is not an error
 */
export function throwIfApiError(response, fallbackMessage) {
  if (!response) throw new Error(fallbackMessage)
  if (response.statusCode >= 400) {
    throw new Error(response.message || response.error || fallbackMessage)
  }
  return response
}

/**
 * Check if the Auth0 CLI session is valid by making a simple API call.
 * A session whose token lacks a scope is still valid: the scope preflight reports the missing scope.
 * @param {number} timeout - Timeout in ms (default 10s for quick check)
 * @returns {Promise<boolean>} True if session is valid
 */
export async function isSessionValid(timeout = 10000) {
  try {
    // Try a lightweight API call to check if session is valid (needs read:clients, in BOOTSTRAP_SCOPES)
    await $({ timeout })`auth0 api get clients?per_page=1 --no-input`
    return true
  } catch (e) {
    return isInsufficientScope(e)
  }
}
