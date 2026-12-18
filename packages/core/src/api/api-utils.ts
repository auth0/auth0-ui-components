/**
 * Shared client initialization helpers.
 * @module api-utils
 * @internal
 */

import type { FetcherAuthParams, FetcherSupplier, SpaAuthConfig } from '../auth/auth-types';
import { ensureTrailingSlash, toReturnTo } from '../auth/auth-utils';
import { withMfaStepUp } from '../services/mfa-step-up/mfa-step-up-interceptor';

import { isUnmetRequirementsError, isUnmetRequirementsResponse } from './error-utils';
import { ContentType, HeaderName } from './http-constants';
import {
  buildTelemetryHeader,
  type TelemetryComponentGetter,
  type TelemetryConfig,
} from './telemetry';
import { coordinateProxyRequest, createCoordinatedTokenGetter } from './token-coordination';

export const AUTH0_SCOPE_HEADER = HeaderName.Auth0Scope;

/**
 * @param fetcher - Sends a request.
 * @param startLogin - Sends the user to a new login for the audience and scopes of the failed request, which brings them back to the page they were on.
 * @returns A fetcher that has the user pass MFA when the server asks for it, then sends the request again.
 * When the user has nothing to answer with (`unmet_authentication_requirements`), it starts a new login instead.
 */
function fetcherWithStepUp(
  fetcher: FetcherSupplier,
  startLogin?: (returnTo: string, authParams?: FetcherAuthParams) => void | Promise<void>,
): FetcherSupplier {
  const login = async (authParams?: FetcherAuthParams) => {
    try {
      await startLogin?.(toReturnTo(window.location), authParams);
    } catch (failure) {
      console.warn('Could not start a new login:', failure);
    }
  };

  return async (url, init, authParams) => {
    try {
      const result = await withMfaStepUp(() => fetcher(url, init, authParams));
      if (startLogin && (await isUnmetRequirementsResponse(result))) await login(authParams);
      return result;
    } catch (error) {
      if (startLogin && isUnmetRequirementsError(error)) await login(authParams);
      throw error;
    }
  };
}

/**
 * Configuration for proxy mode fetcher with telemetry.
 */
export interface ProxyFetcherConfig {
  customFetcher?: (
    url: string,
    init?: RequestInit,
    authParams?: FetcherAuthParams,
  ) => Promise<Response>;
  telemetry: TelemetryConfig;
  getComponent: TelemetryComponentGetter;
  disableTokenRequestQueue?: boolean;
  proxyUrl?: string;
}

/**
 * @param proxyUrl - The auth proxy.
 * @returns A function that sends the user to the login of the proxy, for the audience and scopes
 * of the request that needs it. The login replaces the app's scopes with `scope`, so the default
 * ones are added to it.
 */
const startLoginAtProxy =
  (proxyUrl: string) =>
  (returnTo: string, { audience, scope }: FetcherAuthParams = {}) => {
    const loginUrl = new URL('auth/login', ensureTrailingSlash(proxyUrl));
    loginUrl.search = new URLSearchParams({
      returnTo,
      prompt: 'login',
      ...(audience && { audience }),
      ...(scope?.length && {
        scope: [...new Set(['openid', 'profile', 'email', 'offline_access', ...scope])].join(' '),
      }),
    }).toString();
    window.location.assign(loginUrl);
  };

/**
 * Creates a fetcher function for proxy mode that injects scopes via auth0-scope header.
 * The proxy will extract scopes from the header and request the appropriate token.
 * Also adds telemetry header with component info from getComponent callback.
 * @param config - Fetcher configuration with optional custom fetcher, telemetry config, and getComponent callback
 * @returns Fetcher function that sets auth0-scope, content-type, and telemetry headers
 * @internal
 */
export function createProxyFetcher(config: ProxyFetcherConfig): FetcherSupplier {
  const fetchFn = config.customFetcher;
  const fetcher: FetcherSupplier = async (url, init, authParams) => {
    const headers = new Headers(init?.headers);
    if (init?.body) {
      headers.set(HeaderName.ContentType, ContentType.JSON);
    }
    if (config.telemetry.enabled) {
      headers.set(
        HeaderName.Auth0Client,
        buildTelemetryHeader({
          isProxyMode: true,
          component: config.getComponent(),
          ...config.telemetry,
        }),
      );
    }
    const send = (scope: string[] | undefined) => {
      const requestHeaders = new Headers(headers);
      if (scope?.length) {
        requestHeaders.set(HeaderName.Auth0Scope, scope.join(' '));
      }
      if (fetchFn) {
        const requestAuthParams =
          scope === authParams?.scope ? authParams : { ...authParams, scope };
        return fetchFn(url, { ...init, headers: requestHeaders }, requestAuthParams);
      }
      return fetch(url, { ...init, headers: requestHeaders });
    };
    return config.disableTokenRequestQueue
      ? send(authParams?.scope)
      : coordinateProxyRequest(authParams, init, send);
  };
  return fetcherWithStepUp(
    fetcher,
    config.proxyUrl ? startLoginAtProxy(config.proxyUrl) : undefined,
  );
}

/**
 * Creates a fetcher function for SPA mode using Auth0 SDK's createFetcher.
 * Also adds telemetry header with component info from getComponent callback.
 * @param config - SPA auth configuration with context interface
 * @param dpopNonceId - Unique identifier for DPoP nonce management
 * @param telemetry - Telemetry configuration
 * @param getComponent - Callback to get current component name
 * @returns Fetcher function that delegates to SDK's fetchWithAuth with JSON content-type and telemetry
 * @internal
 */
export function createSpaFetcher(
  config: SpaAuthConfig,
  dpopNonceId: string,
  telemetry: TelemetryConfig,
  getComponent: TelemetryComponentGetter,
): FetcherSupplier {
  const { contextInterface, disableTokenRequestQueue } = config;
  const { loginWithRedirect } = contextInterface;
  const startLogin =
    loginWithRedirect &&
    ((returnTo: string, { audience, scope }: FetcherAuthParams = {}) =>
      loginWithRedirect({
        appState: { returnTo },
        authorizationParams: {
          prompt: 'login',
          ...(audience && { audience }),
          ...(scope?.length && { scope: scope.join(' ') }),
        },
      }));
  const sdkFetcher = contextInterface.createFetcher({
    dpopNonceId,
    ...(!disableTokenRequestQueue &&
      contextInterface.getAccessTokenSilently && {
        getAccessToken: createCoordinatedTokenGetter(contextInterface.getAccessTokenSilently),
      }),
  });
  return fetcherWithStepUp((url, init, authParams) => {
    const headers = new Headers(init?.headers);
    if (init?.body) {
      headers.set(HeaderName.ContentType, ContentType.JSON);
    }
    if (telemetry.enabled) {
      headers.set(
        HeaderName.Auth0Client,
        buildTelemetryHeader({
          isProxyMode: false,
          component: getComponent(),
          ...telemetry,
        }),
      );
    }
    return sdkFetcher.fetchWithAuth(
      url,
      { ...init, headers },
      {
        scope: authParams?.scope,
        audience: authParams?.audience,
      },
    );
  }, startLogin);
}
