/**
 * Permission API type definitions.
 * @module permission-api-types
 * @internal
 */

/**
 * Permission API client interface.
 * Resolves to `undefined` when the permissions are not known, and `[]` when none are granted.
 */
export interface PermissionApiClient {
  getPermissions: () => Promise<string[] | undefined>;
}
