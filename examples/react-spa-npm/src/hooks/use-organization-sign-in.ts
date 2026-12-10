import { useAuth0 } from '@auth0/auth0-react';
import { useCallback } from 'react';

/**
 * Signs the user in to another organization, or back to the default one when no id is given.
 * Cached tokens are not specific to an organization, so they are cleared first.
 */
export function useOrganizationSignIn() {
  const { logout, loginWithRedirect } = useAuth0();

  const signInToOrganization = useCallback(
    async (organizationId: string | undefined, returnTo: string) => {
      await logout({ openUrl: false });
      await loginWithRedirect({
        ...(organizationId ? { authorizationParams: { organization: organizationId } } : {}),
        appState: { returnTo },
      });
    },
    [logout, loginWithRedirect],
  );

  return { signInToOrganization };
}
