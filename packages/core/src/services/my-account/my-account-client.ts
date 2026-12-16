/**
 * MyAccount client initialization.
 * @module my-account-client
 * @internal
 */

import { MyAccountClient } from '@auth0/myaccount-js';

import { createProxyFetcher, createSpaFetcher } from '../../api/api-utils';
import type { TelemetryComponentGetter, TelemetryConfig } from '../../api/telemetry';
import type { ClientAuthConfig } from '../../auth/auth-types';

export const MY_ACCOUNT_PROXY_PATH = 'me';
export const MY_ACCOUNT_DPOP_NONCE_ID = '__auth0_my_account_api__';

/**
 * Creates a MyAccountClient configured for the given auth mode.
 * @param config - Auth configuration (proxy or SPA mode)
 * @param telemetry - Telemetry configuration (css, distribution, framework)
 * @param getComponent - Callback to get current component name
 * @returns Configured MyAccountClient instance
 * @internal
 */
export function createMyAccountClient(
  config: ClientAuthConfig,
  telemetry: TelemetryConfig,
  getComponent: TelemetryComponentGetter,
) {
  const isProxyMode = config.mode === 'proxy';

  if (isProxyMode) {
    return new MyAccountClient({
      domain: config.domain ?? '',
      baseUrl: new URL(MY_ACCOUNT_PROXY_PATH, config.proxyUrl).href,
      telemetry: false, // We handle telemetry in our custom fetcher
      maxRetries: 0, // Retries are handled by TanStack Query, not the SDK
      fetcher: createProxyFetcher({
        customFetcher: config.fetcher,
        telemetry,
        getComponent,
        disableTokenRequestQueue: config.disableTokenRequestQueue,
        proxyUrl: config.proxyUrl,
      }),
    });
  }

  return new MyAccountClient({
    domain: config.domain,
    telemetry: false, // We handle telemetry in our custom fetcher
    maxRetries: 0, // Retries are handled by TanStack Query, not the SDK
    fetcher: createSpaFetcher(config, MY_ACCOUNT_DPOP_NONCE_ID, telemetry, getComponent),
  });
}
