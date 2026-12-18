/**
 * Permission API service for fetching user permissions.
 * @module permission-api-service
 * @internal
 */
import { z } from 'zod';

import { tokenQueue } from '../../api/token-queue';
import type { ClientAuthConfig, ProxyAuthConfig, SpaAuthConfig } from '../../auth/auth-types';
import { ensureTrailingSlash } from '../../auth/auth-utils';

import type { PermissionApiClient } from './permission-api-types';
import { PERMISSION_CLAIM } from './permission-constants';

const permissionsSchema = z.array(z.string());

/**
 * Initializes a Permission API client based on auth configuration.
 * @param auth - Auth config (SPA or Proxy mode).
 * @returns Permission API client instance.
 * @internal
 */
export function initializePermissionClient(auth: ClientAuthConfig): PermissionApiClient {
  return auth.mode === 'proxy'
    ? createProxyPermissionClient(auth.proxyUrl, auth.fetcher)
    : createSpaPermissionClient(auth);
}

/**
 * Creates a proxy-based permission client.
 * Fetches permissions from /auth/profile endpoint.
 * @param authProxyUrl - Base URL for the auth proxy.
 * @param customFetch - The host's fetcher to send the request with. Defaults to the global `fetch`.
 * @returns Proxy-based Permission client.
 */
function createProxyPermissionClient(
  authProxyUrl: string,
  customFetch: ProxyAuthConfig['fetcher'] = (...args) => fetch(...args),
): PermissionApiClient {
  return {
    getPermissions: async () => {
      try {
        const res = await customFetch(
          new URL('auth/profile', ensureTrailingSlash(authProxyUrl)).toString(),
        );

        if (!res.ok) {
          console.warn('Failed to fetch user profile for permissions');
          return undefined;
        }

        const profile = await res.json();
        const parsed = permissionsSchema.safeParse(profile?.[PERMISSION_CLAIM]);

        return parsed.success ? parsed.data : undefined;
      } catch (error) {
        console.warn('Error fetching user permissions:', error);
        return undefined;
      }
    },
  };
}

/**
 * Reads the permissions claim from the ID token.
 * @param contextInterface - Auth0 context interface from SPA SDK.
 * @returns The claim, or `undefined` when it is missing.
 */
async function readPermissionClaim(
  contextInterface: SpaAuthConfig['contextInterface'],
): Promise<string[] | undefined> {
  const claims = await contextInterface.getIdTokenClaims?.();
  const parsed = permissionsSchema.safeParse(claims?.[PERMISSION_CLAIM]);
  return parsed.success ? parsed.data : undefined;
}

/**
 * Creates a SPA-based permission client.
 * Reads the permissions claim from the ID token. When it is missing, refreshes the My Organization
 * token once so Auth0 issues a new ID token with the claim, then reads it again.
 * @param auth - SPA auth configuration.
 * @returns SPA-based Permission client.
 */
function createSpaPermissionClient(auth: SpaAuthConfig): PermissionApiClient {
  const { contextInterface, disableTokenRequestQueue } = auth;

  return {
    getPermissions: async () => {
      if (!contextInterface.getIdTokenClaims) {
        console.warn(
          'getIdTokenClaims not available. ' +
            'Ensure Auth0Provider from @auth0/auth0-react wraps your app.',
        );
        return undefined;
      }

      try {
        const permissions = await readPermissionClaim(contextInterface);
        const { getAccessTokenSilently } = contextInterface;
        if (permissions || !getAccessTokenSilently) return permissions;

        const domain = auth.domain.replace(/^https?:\/\//, '').replace(/\/$/, '');
        const myOrgAudience = `https://${domain}/my-org/`;
        const refreshMyOrgToken = () =>
          getAccessTokenSilently({
            authorizationParams: { audience: myOrgAudience },
            cacheMode: 'off',
            detailedResponse: true,
          });
        await (disableTokenRequestQueue ? refreshMyOrgToken() : tokenQueue.run(refreshMyOrgToken));

        return await readPermissionClaim(contextInterface);
      } catch (error) {
        console.warn('Error fetching permissions:', error);
        return undefined;
      }
    },
  };
}
