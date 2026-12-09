'use client';

import * as React from 'react';

import { useCoreClient } from '@/hooks/shared/use-core-client';
import type {
  PermissionContextValue,
  PermissionProviderProps,
} from '@/types/permissions/permissions-types';

export const PermissionContext = React.createContext<PermissionContextValue | null>(null);

/**
 * Provides the current user's permissions to descendants. Permissions are fetched the first time a
 * descendant calls `usePermissions`, so pages without gated components make no token request.
 * @param props - Provider props.
 * @param props.children - Child components.
 * @param props.isAuthenticated - Whether the user is authenticated.
 * @param props.disablePermissionEnforcement - Skip all permission checks; every flag resolves to true.
 * @returns Permission context provider.
 * @internal
 */
export function PermissionProvider({
  children,
  isAuthenticated,
  disablePermissionEnforcement = false,
}: PermissionProviderProps): React.JSX.Element {
  const { coreClient } = useCoreClient();
  const [permissions, setPermissions] = React.useState<string[] | undefined>(undefined);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRequested, setIsRequested] = React.useState(false);
  const requestPermissions = React.useCallback(() => setIsRequested(true), []);

  React.useEffect(() => {
    if (!isRequested) return;

    let cancelled = false;

    /**
     * Fetches permissions from the API.
     */
    async function fetchPermissions() {
      if (!coreClient || !isAuthenticated || disablePermissionEnforcement) {
        setPermissions([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const permissionClient = coreClient.getPermissionApiClient();
        const fetchedPermissions = await permissionClient.getPermissions();

        if (!cancelled) {
          setPermissions(fetchedPermissions);
        }
      } catch (error) {
        console.warn('Failed to fetch permissions:', error);
        if (!cancelled) {
          setPermissions(undefined);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchPermissions();

    return () => {
      cancelled = true;
    };
  }, [isRequested, coreClient, isAuthenticated, disablePermissionEnforcement]);

  const value = React.useMemo<PermissionContextValue>(
    () => ({ permissions, isLoading, disablePermissionEnforcement, requestPermissions }),
    [permissions, isLoading, disablePermissionEnforcement, requestPermissions],
  );

  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
}
