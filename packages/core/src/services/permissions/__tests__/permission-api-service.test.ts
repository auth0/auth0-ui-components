import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tokenQueue } from '../../../api/token-queue';
import type { ClientAuthConfig, SpaAuthConfig } from '../../../auth/auth-types';
import { initializePermissionClient } from '../permission-api-service';
import { PERMISSION_CLAIM } from '../permission-constants';

describe('permission-api-service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('initializePermissionClient', () => {
    it('returns proxy client when mode is proxy', () => {
      const auth: ClientAuthConfig = {
        mode: 'proxy',
        proxyUrl: 'https://example.com',
      };

      const client = initializePermissionClient(auth);

      expect(client).toHaveProperty('getPermissions');
      expect(typeof client.getPermissions).toBe('function');
    });

    it('returns SPA client when mode is spa', () => {
      const auth: ClientAuthConfig = {
        mode: 'spa',
        domain: 'example.auth0.com',
        contextInterface: {
          getConfiguration: () => ({ domain: 'example.auth0.com', clientId: 'test' }),
          mfa: {} as SpaAuthConfig['contextInterface']['mfa'],
          createFetcher: vi.fn(),
          getIdTokenClaims: vi.fn(),
        },
      };

      const client = initializePermissionClient(auth);

      expect(client).toHaveProperty('getPermissions');
      expect(typeof client.getPermissions).toBe('function');
    });
  });

  describe('proxy permission client', () => {
    const proxyUrl = 'https://example.com';
    const jsonResponse = (body: unknown) => ({ ok: true, json: () => Promise.resolve(body) });

    it('fetches permissions from /auth/profile', async () => {
      const mockPermissions = ['read:my_org:members', 'create:my_org:member_invitations'];
      const mockFetch = vi
        .fn()
        .mockResolvedValue(jsonResponse({ [PERMISSION_CLAIM]: mockPermissions }));
      global.fetch = mockFetch;

      const client = initializePermissionClient({ mode: 'proxy', proxyUrl });
      const permissions = await client.getPermissions();

      expect(mockFetch).toHaveBeenCalledWith(`${proxyUrl}/auth/profile`);
      expect(permissions).toEqual(mockPermissions);
    });

    it('fetches with the fetcher of the host, and never with the global fetch', async () => {
      const globalFetch = vi.fn();
      global.fetch = globalFetch;
      const fetcher = vi
        .fn()
        .mockResolvedValue(jsonResponse({ [PERMISSION_CLAIM]: ['read:my_org:members'] }));

      const client = initializePermissionClient({ mode: 'proxy', proxyUrl, fetcher });
      const permissions = await client.getPermissions();

      expect(fetcher).toHaveBeenCalledWith(`${proxyUrl}/auth/profile`);
      expect(permissions).toEqual(['read:my_org:members']);
      expect(globalFetch).not.toHaveBeenCalled();
    });

    it('resolves /auth/profile against a proxy URL with a trailing slash or a path', async () => {
      const mockFetch = vi.fn().mockResolvedValue(jsonResponse({ [PERMISSION_CLAIM]: [] }));
      global.fetch = mockFetch;

      const client = initializePermissionClient({
        mode: 'proxy',
        proxyUrl: 'https://example.com/app/',
      });
      await client.getPermissions();

      expect(mockFetch).toHaveBeenCalledWith('https://example.com/app/auth/profile');
    });

    it('returns an empty list when the claim is empty', async () => {
      global.fetch = vi.fn().mockResolvedValue(jsonResponse({ [PERMISSION_CLAIM]: [] }));

      const client = initializePermissionClient({ mode: 'proxy', proxyUrl });

      expect(await client.getPermissions()).toEqual([]);
    });

    it('returns undefined when the profile response is not ok', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 401 });

      const client = initializePermissionClient({ mode: 'proxy', proxyUrl });

      expect(await client.getPermissions()).toBeUndefined();
      expect(consoleWarnSpy).toHaveBeenCalledWith('Failed to fetch user profile for permissions');
    });

    it('returns undefined when the claim is not an array', async () => {
      global.fetch = vi
        .fn()
        .mockResolvedValue(jsonResponse({ [PERMISSION_CLAIM]: 'not-an-array' }));

      const client = initializePermissionClient({ mode: 'proxy', proxyUrl });

      expect(await client.getPermissions()).toBeUndefined();
    });

    it('returns undefined when the claim is missing', async () => {
      global.fetch = vi.fn().mockResolvedValue(jsonResponse({}));

      const client = initializePermissionClient({ mode: 'proxy', proxyUrl });

      expect(await client.getPermissions()).toBeUndefined();
    });

    it('returns undefined and logs a warning when the profile request throws', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const mockError = new Error('Network error');
      global.fetch = vi.fn().mockRejectedValue(mockError);

      const client = initializePermissionClient({ mode: 'proxy', proxyUrl });

      expect(await client.getPermissions()).toBeUndefined();
      expect(consoleWarnSpy).toHaveBeenCalledWith('Error fetching user permissions:', mockError);
    });
  });

  describe('SPA permission client', () => {
    const audience = 'https://example.auth0.com/my-org/';

    const createSpaAuth = (
      getIdTokenClaims?: () => Promise<Record<string, unknown> | undefined>,
      getAccessTokenSilently?: SpaAuthConfig['contextInterface']['getAccessTokenSilently'],
      overrides: Partial<SpaAuthConfig> = {},
    ): ClientAuthConfig => ({
      mode: 'spa',
      domain: 'example.auth0.com',
      contextInterface: {
        getConfiguration: () => ({ domain: 'example.auth0.com', clientId: 'test' }),
        mfa: {} as SpaAuthConfig['contextInterface']['mfa'],
        createFetcher: vi.fn(),
        getIdTokenClaims,
        getAccessTokenSilently,
      },
      ...overrides,
    });

    it('fetches permissions from ID token claims', async () => {
      const mockPermissions = ['read:my_org:members', 'delete:my_org:memberships'];
      const getIdTokenClaims = vi.fn().mockResolvedValue({ [PERMISSION_CLAIM]: mockPermissions });
      const getAccessTokenSilently = vi.fn();

      const client = initializePermissionClient(
        createSpaAuth(getIdTokenClaims, getAccessTokenSilently),
      );

      expect(await client.getPermissions()).toEqual(mockPermissions);
      expect(getAccessTokenSilently).not.toHaveBeenCalled();
    });

    it('refreshes the My Organization token once and rereads the claim when it is missing', async () => {
      const getIdTokenClaims = vi
        .fn()
        .mockResolvedValueOnce({ sub: 'user123' })
        .mockResolvedValueOnce({ [PERMISSION_CLAIM]: ['read:my_org:domains'] });
      const getAccessTokenSilently = vi
        .fn()
        .mockResolvedValue({ access_token: 'at', token_type: 'Bearer' });

      const client = initializePermissionClient(
        createSpaAuth(getIdTokenClaims, getAccessTokenSilently),
      );

      expect(await client.getPermissions()).toEqual(['read:my_org:domains']);
      expect(getAccessTokenSilently).toHaveBeenCalledTimes(1);
      expect(getAccessTokenSilently).toHaveBeenCalledWith({
        authorizationParams: { audience },
        cacheMode: 'off',
        detailedResponse: true,
      });
    });

    it('runs the refresh through the token request queue', async () => {
      const runSpy = vi.spyOn(tokenQueue, 'run');
      const getIdTokenClaims = vi.fn().mockResolvedValue({ sub: 'user123' });
      const getAccessTokenSilently = vi
        .fn()
        .mockResolvedValue({ access_token: 'at', token_type: 'Bearer' });

      await initializePermissionClient(
        createSpaAuth(getIdTokenClaims, getAccessTokenSilently),
      ).getPermissions();

      expect(runSpy).toHaveBeenCalledTimes(1);
      expect(getAccessTokenSilently).toHaveBeenCalledTimes(1);
    });

    it('skips the queue when the token request queue is disabled', async () => {
      const runSpy = vi.spyOn(tokenQueue, 'run');
      const getIdTokenClaims = vi.fn().mockResolvedValue({ sub: 'user123' });
      const getAccessTokenSilently = vi
        .fn()
        .mockResolvedValue({ access_token: 'at', token_type: 'Bearer' });

      await initializePermissionClient(
        createSpaAuth(getIdTokenClaims, getAccessTokenSilently, {
          disableTokenRequestQueue: true,
        }),
      ).getPermissions();

      expect(runSpy).not.toHaveBeenCalled();
      expect(getAccessTokenSilently).toHaveBeenCalledTimes(1);
    });

    it('builds the audience from a domain with a scheme and trailing slash', async () => {
      const getIdTokenClaims = vi.fn().mockResolvedValue({ sub: 'user123' });
      const getAccessTokenSilently = vi
        .fn()
        .mockResolvedValue({ access_token: 'at', token_type: 'Bearer' });

      await initializePermissionClient(
        createSpaAuth(getIdTokenClaims, getAccessTokenSilently, {
          domain: 'https://example.auth0.com/',
        }),
      ).getPermissions();

      expect(getAccessTokenSilently).toHaveBeenCalledWith(
        expect.objectContaining({ authorizationParams: { audience } }),
      );
    });

    it('refreshes when there are no ID token claims', async () => {
      const getIdTokenClaims = vi
        .fn()
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce({ [PERMISSION_CLAIM]: ['read:my_org:domains'] });
      const getAccessTokenSilently = vi
        .fn()
        .mockResolvedValue({ access_token: 'at', token_type: 'Bearer' });

      const client = initializePermissionClient(
        createSpaAuth(getIdTokenClaims, getAccessTokenSilently),
      );

      expect(await client.getPermissions()).toEqual(['read:my_org:domains']);
    });

    it('refreshes when the claim is not an array', async () => {
      const getIdTokenClaims = vi
        .fn()
        .mockResolvedValueOnce({ [PERMISSION_CLAIM]: 'not-an-array' })
        .mockResolvedValueOnce({ [PERMISSION_CLAIM]: ['read:my_org:domains'] });
      const getAccessTokenSilently = vi
        .fn()
        .mockResolvedValue({ access_token: 'at', token_type: 'Bearer' });

      const client = initializePermissionClient(
        createSpaAuth(getIdTokenClaims, getAccessTokenSilently),
      );

      expect(await client.getPermissions()).toEqual(['read:my_org:domains']);
    });

    it('returns undefined when the claim is still missing after the refresh', async () => {
      const getIdTokenClaims = vi.fn().mockResolvedValue({ sub: 'user123' });
      const getAccessTokenSilently = vi
        .fn()
        .mockResolvedValue({ access_token: 'at', token_type: 'Bearer' });

      const client = initializePermissionClient(
        createSpaAuth(getIdTokenClaims, getAccessTokenSilently),
      );

      expect(await client.getPermissions()).toBeUndefined();
      expect(getAccessTokenSilently).toHaveBeenCalledTimes(1);
    });

    it('returns undefined when the claim is missing and getAccessTokenSilently is not available', async () => {
      const getIdTokenClaims = vi.fn().mockResolvedValue({ sub: 'user123' });

      const client = initializePermissionClient(createSpaAuth(getIdTokenClaims));

      expect(await client.getPermissions()).toBeUndefined();
    });

    it('returns undefined when getIdTokenClaims is not available', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const client = initializePermissionClient(createSpaAuth(undefined));

      expect(await client.getPermissions()).toBeUndefined();
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'getIdTokenClaims not available. Ensure Auth0Provider from @auth0/auth0-react wraps your app.',
      );
    });

    it('returns undefined and logs a warning when the token request fails', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const mockError = new Error('mfa_required');
      const getIdTokenClaims = vi.fn().mockResolvedValue({ sub: 'user123' });
      const getAccessTokenSilently = vi.fn().mockRejectedValue(mockError);

      const client = initializePermissionClient(
        createSpaAuth(getIdTokenClaims, getAccessTokenSilently),
      );

      expect(await client.getPermissions()).toBeUndefined();
      expect(consoleWarnSpy).toHaveBeenCalledWith('Error fetching permissions:', mockError);
    });

    it('returns undefined and logs a warning when reading the claims fails', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const mockError = new Error('Token error');
      const getIdTokenClaims = vi.fn().mockRejectedValue(mockError);

      const client = initializePermissionClient(createSpaAuth(getIdTokenClaims));

      expect(await client.getPermissions()).toBeUndefined();
      expect(consoleWarnSpy).toHaveBeenCalledWith('Error fetching permissions:', mockError);
    });
  });
});
