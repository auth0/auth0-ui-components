/**
 * Authentication type definitions for Auth0 integration.
 * @module auth-types
 * @internal
 */

import type { MyAccountClient } from '@auth0/myaccount-js';
import type { MyOrganizationClient } from '@auth0/myorganization-js';

import type { I18nServiceInterface } from '../i18n/i18n-types';
import type {
  MfaStepUpMachine,
  MfaStepUpOptions,
} from '../services/mfa-step-up/flow/mfa-step-up-flow-types';
import type { MfaApiClient } from '../services/mfa-step-up/mfa-step-up-api-types';
import type { PermissionApiClient } from '../services/permissions/permission-api-types';

/**
 * Auth parameters for fetcher functions.
 *
 * Intentionally custom: internal abstraction used by the fetcher layer, not a
 * direct SDK API request/response type.
 * @internal
 */
export interface FetcherAuthParams {
  scope?: string[];
  audience?: string;
}

/**
 * Custom fetcher function signature expected by Auth0 SDK clients.
 * @internal
 */
export type FetcherSupplier = (
  url: string,
  init?: RequestInit,
  authParams?: FetcherAuthParams,
) => Promise<Response>;

/**
 * Detailed access token response returned by the SDK.
 *
 * Intentionally minimal: `@auth0/auth0-spa-js` exports the full type but is not a dependency
 * of this package.
 * @internal
 */
export interface AccessTokenDetails {
  access_token: string;
  token_type: string;
}

/**
 * Token function exposed by the Auth0 context.
 * @internal
 */
export type GetAccessTokenSilentlyFunction = (options: {
  authorizationParams?: { audience?: string; scope?: string };
  detailedResponse: true;
  cacheMode?: 'on' | 'off' | 'cache-only';
}) => Promise<AccessTokenDetails | undefined>;

/**
 * Options for creating a fetcher.
 * @internal
 */
export interface CreateFetcherOptions {
  dpopNonceId?: string;
  getAccessToken?: (authParams?: FetcherAuthParams) => Promise<AccessTokenDetails>;
}

/**
 * Fetcher interface returned by createFetcher.
 * @internal
 */
export interface Auth0Fetcher {
  fetchWithAuth: (
    url: string,
    init: RequestInit | undefined,
    authParams: FetcherAuthParams | undefined,
  ) => Promise<Response>;
}

/**
 * Function signature for createFetcher.
 * @internal
 */
export type CreateFetcherFunction = (options: CreateFetcherOptions) => Auth0Fetcher;

/**
 * Response structure from the token endpoint.
 *
 * Intentionally custom: `@auth0/auth0-spa-js` exports a similar type (with an
 * additional `token_type` field) but is not a dependency of this package.
 * @internal
 */
export type TokenEndpointResponse = {
  id_token: string;
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
};

/**
 * Client configuration for Auth0 SDK.
 * @internal
 */
export interface ClientConfiguration {
  /**
   * The Auth0 domain that was configured
   */
  domain: string;
  /**
   * The Auth0 client ID that was configured
   */
  clientId: string;
}

/**
 * Basic Auth0 context interface for minimal authentication operations.
 * @internal
 */
export interface BasicAuth0ContextInterface {
  getConfiguration: () => Readonly<ClientConfiguration>;
  mfa: MfaApiClient;
  createFetcher: CreateFetcherFunction;
  getAccessTokenSilently?: GetAccessTokenSilentlyFunction;
  getIdTokenClaims?: () => Promise<Record<string, unknown> | undefined>;
  loginWithRedirect?: (options?: {
    appState?: { returnTo?: string };
    authorizationParams?: { prompt?: string; audience?: string; scope?: string };
  }) => Promise<void>;
}

/**
 * Auth config for proxy mode — routes requests through an auth proxy URL.
 * @internal
 */
export type ProxyAuthConfig = {
  mode: 'proxy';
  proxyUrl: string;
  domain?: string;
  fetcher?: (url: string, init?: RequestInit) => Promise<Response>;
  disableTokenRequestQueue?: boolean;
};

/**
 * Auth config for SPA mode — uses a context interface and Auth0 domain directly.
 * @internal
 */
export type SpaAuthConfig = {
  mode: 'spa';
  contextInterface: BasicAuth0ContextInterface;
  domain: string;
  disableTokenRequestQueue?: boolean;
};

/**
 * Discriminated union of the two supported auth configurations.
 * @internal
 */
export type ClientAuthConfig = ProxyAuthConfig | SpaAuthConfig;

/**
 * Authentication details for provider configuration.
 * @internal
 */
export interface AuthDetails {
  domain?: string | undefined;
  authProxyUrl?: string | undefined;
  contextInterface?: BasicAuth0ContextInterface | undefined;
  fetcher?: (url: string, init?: RequestInit, authParams?: FetcherAuthParams) => Promise<Response>;
  disableTokenRequestQueue?: boolean;
  previewMode?: boolean; // For docs - skip API client initialization
}

/**
 * Base interface for CoreClient functionality.
 * @internal
 */
export interface BaseCoreClientInterface {
  auth: AuthDetails;
  i18nService: I18nServiceInterface;
  isProxyMode: () => boolean;
  getDomain: () => string | undefined;
}

export type CreateMfaStepUpMachineOptions = Omit<MfaStepUpOptions, 'apiClient' | 'isProxyMode'>;

/**
 * Full CoreClient interface with API clients.
 * @internal
 */
export interface CoreClientInterface extends BaseCoreClientInterface {
  myAccountApiClient: MyAccountClient | undefined;
  myOrganizationApiClient: MyOrganizationClient | undefined;
  getMyAccountApiClient: () => MyAccountClient;
  getMyOrganizationApiClient: () => MyOrganizationClient;
  createMfaStepUpMachine: (options: CreateMfaStepUpMachineOptions) => MfaStepUpMachine;
  getPermissionApiClient: () => PermissionApiClient;
}
