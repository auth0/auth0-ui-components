/**
 * Permissions types
 * @module permissions-types
 */

import type {
  PermissionOptions,
  PermissionResolver,
  PermissionSpec,
  ResolvedPermissions,
} from '@auth0/universal-components-core';

export interface PermissionContextValue {
  permissions: string[] | undefined;
  isLoading: boolean;
  disablePermissionEnforcement?: boolean;
  requestPermissions?: () => void;
}

export interface PermissionProviderProps {
  children: React.ReactNode;
  isAuthenticated?: boolean;
  disablePermissionEnforcement?: boolean;
}

/** Return type for usePermissions hook */
export interface UsePermissionsResult {
  permissions: string[] | undefined;
  isLoading: boolean;
  createPermissionResolver: <TSpec extends PermissionSpec>(
    resolver: PermissionResolver<TSpec>,
    options?: PermissionOptions,
  ) => ResolvedPermissions<TSpec>;
}
