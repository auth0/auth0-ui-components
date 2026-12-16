import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SpaAuthConfig } from '../../auth/auth-types';
import {
  createMockContextInterface,
  TEST_DOMAIN,
} from '../../internals/__mocks__/shared/api-service.mocks';
import { mfaStepUpStore } from '../../services/mfa-step-up/flow/mfa-step-up-store';
import { AUTH0_SCOPE_HEADER, createProxyFetcher, createSpaFetcher } from '../api-utils';
import { ContentType, HeaderName } from '../http-constants';
import type { TelemetryConfig } from '../telemetry';

import { stubFetch } from './__mocks__/api-utils.mocks';
import { createDeferred } from './__mocks__/deferred';

const defaultTelemetry: TelemetryConfig = {
  css: 'unknown',
  distribution: 'npm',
  framework: 'react',
  enabled: true,
};

const mockGetComponent = () => 'test-component';

describe('api-utils', () => {
  describe('passing MFA when a request needs it', () => {
    const mfaRequired = () =>
      Response.json({ error: 'mfa_required', mfa_token: 'tok' }, { status: 403 });
    let stopAnswering: (() => void) | undefined;

    afterEach(() => {
      stopAnswering?.();
      vi.unstubAllGlobals();
    });

    const answerStepUp = (act: 'complete' | 'cancel') => {
      stopAnswering = mfaStepUpStore.subscribe(() => {
        const request = mfaStepUpStore.getSnapshot();
        if (request) queueMicrotask(() => request[act]());
      });
    };

    it('sends the request again once the user passed MFA (proxy)', async () => {
      const ok = Response.json({ ok: true });
      const mockFetch = vi.fn().mockResolvedValueOnce(mfaRequired()).mockResolvedValueOnce(ok);
      vi.stubGlobal('fetch', mockFetch);
      answerStepUp('complete');
      const fetcher = createProxyFetcher({
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });

      await expect(fetcher('https://example.com/api', { method: 'GET' })).resolves.toBe(ok);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('does not send the request again when the user cancels (proxy)', async () => {
      const mockFetch = vi.fn().mockResolvedValue(mfaRequired());
      vi.stubGlobal('fetch', mockFetch);
      answerStepUp('cancel');
      const fetcher = createProxyFetcher({
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });

      await expect(fetcher('https://example.com/api')).rejects.toMatchObject({ code: 'cancelled' });
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('returns another 403 untouched (proxy)', async () => {
      const forbidden = Response.json({ error: 'forbidden' }, { status: 403 });
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(forbidden));
      const fetcher = createProxyFetcher({
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });

      await expect(fetcher('https://example.com/api')).resolves.toBe(forbidden);
    });

    it('sends the request again when the SDK throws mfa_required (SPA)', async () => {
      const contextInterface = createMockContextInterface();
      const fetchWithAuth = vi
        .fn()
        .mockRejectedValueOnce({ error: 'mfa_required', mfa_token: 'tok' })
        .mockResolvedValueOnce('ok');
      contextInterface.createFetcher = vi.fn(() => ({ fetchWithAuth })) as never;
      answerStepUp('complete');
      const fetcher = createSpaFetcher(
        { contextInterface } as unknown as SpaAuthConfig,
        'nonce',
        defaultTelemetry,
        mockGetComponent,
      );

      await expect(fetcher('https://example.com/api')).resolves.toBe('ok');
      expect(fetchWithAuth).toHaveBeenCalledTimes(2);
    });
  });

  describe('sending the user to a new login when a request needs one', () => {
    const unmet = Object.assign(new Error('unmet'), {
      error: 'unmet_authentication_requirements',
    });

    const stubLocation = (pathname: string, search = '', hash = '') =>
      vi.stubGlobal('window', {
        location: { pathname, search, hash },
      });

    const setup = (fetchWithAuth = vi.fn().mockRejectedValue(unmet)) => {
      const loginWithRedirect = vi.fn().mockResolvedValue(undefined);
      const contextInterface = {
        ...createMockContextInterface(),
        createFetcher: vi.fn(() => ({ fetchWithAuth })),
        loginWithRedirect,
      };
      const fetcher = createSpaFetcher(
        { mode: 'spa', domain: TEST_DOMAIN, contextInterface },
        '__test_nonce__',
        defaultTelemetry,
        mockGetComponent,
      );
      return { fetcher, loginWithRedirect, fetchWithAuth };
    };

    beforeEach(() => stubLocation('/profile', '?tab=mfa', '#security'));
    afterEach(() => vi.unstubAllGlobals());

    it('starts a login that brings the user back to this page', async () => {
      const { fetcher, loginWithRedirect } = setup();

      await expect(fetcher('https://example.com/api')).rejects.toBe(unmet);

      expect(loginWithRedirect).toHaveBeenCalledWith({
        appState: { returnTo: '/profile?tab=mfa#security' },
        authorizationParams: { prompt: 'login' },
      });
    });

    it('asks the new login for the audience and scopes of the failed request', async () => {
      const { fetcher, loginWithRedirect } = setup();

      await fetcher('https://example.com/api', undefined, {
        audience: 'https://tenant.test/me/',
        scope: ['read:me:factors', 'create:me:authentication_methods'],
      }).catch(() => undefined);

      expect(loginWithRedirect).toHaveBeenCalledWith({
        appState: { returnTo: '/profile?tab=mfa#security' },
        authorizationParams: {
          prompt: 'login',
          audience: 'https://tenant.test/me/',
          scope: 'read:me:factors create:me:authentication_methods',
        },
      });
    });

    it('finds the error code in the data of an API error too', async () => {
      const error = { data: { error: 'unmet_authentication_requirements' } };
      const { fetcher, loginWithRedirect } = setup(vi.fn().mockRejectedValue(error));

      await fetcher('https://example.com/api').catch(() => undefined);

      expect(loginWithRedirect).toHaveBeenCalledTimes(1);
    });

    it('never returns to another site', async () => {
      stubLocation('//evil.com/x');
      const { fetcher, loginWithRedirect } = setup();

      await fetcher('https://example.com/api').catch(() => undefined);

      expect(loginWithRedirect).toHaveBeenCalledWith(
        expect.objectContaining({ appState: { returnTo: '/' } }),
      );
    });

    it('throws the original error when the login could not be started', async () => {
      const { fetcher, loginWithRedirect } = setup();
      loginWithRedirect.mockRejectedValueOnce(new Error('blocked'));

      await expect(fetcher('https://example.com/api')).rejects.toBe(unmet);
    });

    it('passes responses and other errors through without a login', async () => {
      const other = new Error('network');
      const ok = setup(vi.fn().mockResolvedValue(new Response()));
      const failing = setup(vi.fn().mockRejectedValue(other));

      await expect(ok.fetcher('https://example.com/api')).resolves.toBeInstanceOf(Response);
      await expect(failing.fetcher('https://example.com/api')).rejects.toBe(other);

      expect(ok.loginWithRedirect).not.toHaveBeenCalled();
      expect(failing.loginWithRedirect).not.toHaveBeenCalled();
    });
  });

  describe('createProxyFetcher', () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    describe('sending the user to the login of the proxy when a request needs a new login', () => {
      const unmetBody = {
        error: 'unmet_authentication_requirements',
        error_description: 'User does not meet the required authentication assurance level',
      };
      const jsonResponse = (body: unknown, status = 401) =>
        new Response(JSON.stringify(body), { status });

      const setup = (response: Response, proxyUrl = 'https://app.test/') => {
        const assign = vi.fn();
        vi.stubGlobal('window', {
          location: { pathname: '/profile', search: '?tab=mfa', hash: '#security', assign },
        });
        const customFetcher = vi.fn().mockResolvedValue(response);
        const fetcher = createProxyFetcher({
          telemetry: defaultTelemetry,
          getComponent: mockGetComponent,
          customFetcher,
          proxyUrl,
        });
        return { fetcher, assign };
      };

      it('goes to /auth/login, back to this page, for a new login, and still returns the response', async () => {
        const response = jsonResponse(unmetBody);
        const { fetcher, assign } = setup(response);

        const result = await fetcher('https://app.test/me/x', undefined, undefined);

        expect(result).toBe(response);
        expect(assign).toHaveBeenCalledTimes(1);
        expect(String(assign.mock.calls[0]?.[0])).toBe(
          'https://app.test/auth/login?returnTo=%2Fprofile%3Ftab%3Dmfa%23security&prompt=login',
        );
      });

      it('asks the new login for the audience and scopes of the failed request, besides the default ones', async () => {
        const { fetcher, assign } = setup(jsonResponse(unmetBody));

        await fetcher('https://app.test/me/x', undefined, {
          audience: 'https://tenant.test/me/',
          scope: ['read:me:factors', 'openid'],
        });

        const params = new URL(String(assign.mock.calls[0]?.[0])).searchParams;
        expect(params.get('audience')).toBe('https://tenant.test/me/');
        expect(params.get('scope')?.split(' ')).toEqual([
          'openid',
          'profile',
          'email',
          'offline_access',
          'read:me:factors',
        ]);
      });

      it('sends no audience or scope when the request has none', async () => {
        const { fetcher, assign } = setup(jsonResponse(unmetBody));

        await fetcher('https://app.test/me/x', undefined, undefined);

        const params = new URL(String(assign.mock.calls[0]?.[0])).searchParams;
        expect([...params.keys()]).toEqual(['returnTo', 'prompt']);
      });

      it('keeps the path of the proxy URL', async () => {
        const { fetcher, assign } = setup(jsonResponse(unmetBody), 'https://app.test/api');

        await fetcher('https://app.test/api/me/x', undefined, undefined);

        expect(String(assign.mock.calls[0]?.[0])).toMatch(
          /^https:\/\/app\.test\/api\/auth\/login\?/,
        );
      });

      it('leaves the body of the response readable', async () => {
        const { fetcher } = setup(jsonResponse(unmetBody));

        const result = await fetcher('https://app.test/me/x', undefined, undefined);

        await expect(result.json()).resolves.toEqual(unmetBody);
      });

      it.each([
        ['a plain-text 401', new Response('The access token has expired', { status: 401 })],
        ['another OAuth error', jsonResponse({ error: 'invalid_grant' })],
        ['a successful response', new Response('{}', { status: 200 })],
      ])('does not log in again for %s', async (_name, response) => {
        const { fetcher, assign } = setup(response);

        await fetcher('https://app.test/me/x', undefined, undefined);

        expect(assign).not.toHaveBeenCalled();
      });
    });

    it('sets content-type header to application/json when body is present', async () => {
      const mockFetch = stubFetch();
      const fetcher = createProxyFetcher({
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });

      await fetcher('https://example.com/api', { method: 'POST', body: '{}' }, undefined);

      const [, requestInit] = mockFetch.mock.calls[0]!;
      expect((requestInit?.headers as Headers).get(HeaderName.ContentType)).toBe(ContentType.JSON);
    });

    it('does not set content-type header when there is no body', async () => {
      const mockFetch = stubFetch();
      const fetcher = createProxyFetcher({
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });

      await fetcher('https://example.com/api', { method: 'GET' }, undefined);

      const [, requestInit] = mockFetch.mock.calls[0]!;
      expect((requestInit?.headers as Headers).get(HeaderName.ContentType)).toBeNull();
    });

    it('does not set content-type header for DELETE without body', async () => {
      const mockFetch = stubFetch();
      const fetcher = createProxyFetcher({
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });

      await fetcher('https://example.com/api/resource/1', { method: 'DELETE' }, undefined);

      const [, requestInit] = mockFetch.mock.calls[0]!;
      expect((requestInit?.headers as Headers).get(HeaderName.ContentType)).toBeNull();
    });

    it('sets auth0-scope header when scope array is provided', async () => {
      const mockFetch = stubFetch();
      const fetcher = createProxyFetcher({
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });

      await fetcher(
        'https://example.com/api',
        { method: 'POST' },
        { scope: ['read:users', 'write:users'] },
      );

      const [url, requestInit] = mockFetch.mock.calls[0]!;
      expect(url).toBe('https://example.com/api');
      expect((requestInit?.headers as Headers).get(AUTH0_SCOPE_HEADER)).toBe(
        'read:users write:users',
      );
    });

    it('does not set auth0-scope header when scope array is empty', async () => {
      const mockFetch = stubFetch();
      const fetcher = createProxyFetcher({
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });

      await fetcher('https://example.com/api', { method: 'GET' }, { scope: [] });

      const [, requestInit] = mockFetch.mock.calls[0]!;
      expect((requestInit?.headers as Headers).get(AUTH0_SCOPE_HEADER)).toBeNull();
    });

    it('does not set auth0-scope header when authParams is undefined', async () => {
      const mockFetch = stubFetch();
      const fetcher = createProxyFetcher({
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });

      await fetcher('https://example.com/api', { method: 'GET' }, undefined);

      const [, requestInit] = mockFetch.mock.calls[0]!;
      expect((requestInit?.headers as Headers).get(AUTH0_SCOPE_HEADER)).toBeNull();
    });

    it('preserves existing headers from init', async () => {
      const mockFetch = stubFetch();
      const fetcher = createProxyFetcher({
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });
      const customHeaders = new Headers({ 'X-Custom': 'value' });

      await fetcher(
        'https://example.com/api',
        { method: 'POST', headers: customHeaders },
        { scope: ['read:users'] },
      );

      const [, requestInit] = mockFetch.mock.calls[0]!;
      const headers = requestInit?.headers as Headers;
      expect(headers.get('X-Custom')).toBe('value');
      expect(headers.get(AUTH0_SCOPE_HEADER)).toBe('read:users');
    });

    it('preserves other init options', async () => {
      const mockFetch = stubFetch();
      const fetcher = createProxyFetcher({
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });
      const body = JSON.stringify({ data: 'test' });

      await fetcher(
        'https://example.com/api',
        { method: 'PUT', body, credentials: 'include' },
        undefined,
      );

      const [, requestInit] = mockFetch.mock.calls[0]!;
      expect(requestInit?.method).toBe('PUT');
      expect(requestInit?.body).toBe(body);
      expect(requestInit?.credentials).toBe('include');
    });

    it('sets Auth0-Client telemetry header with proxy mode', async () => {
      const mockFetch = stubFetch();
      const fetcher = createProxyFetcher({
        telemetry: { css: 'tailwind', distribution: 'npm', framework: 'react', enabled: true },
        getComponent: () => 'user-mfa-management',
      });

      await fetcher('https://example.com/me/authentication-methods', { method: 'GET' }, undefined);

      const [, requestInit] = mockFetch.mock.calls[0]!;
      const header = (requestInit?.headers as Headers).get(HeaderName.Auth0Client);
      expect(header).toBeTruthy();

      const decoded = JSON.parse(atob(header!));
      expect(decoded.is_proxy_mode).toBe(true);
      expect(decoded.component).toBe('user-mfa-management');
      expect(decoded.name).toBe('universal-components');
      expect(decoded.css).toBe('tailwind');
      expect(decoded.distribution).toBe('npm');
      expect(decoded.framework).toBe('react');
    });

    it('uses component from getComponent callback', async () => {
      const mockFetch = stubFetch();
      const fetcher = createProxyFetcher({
        telemetry: { css: 'scoped', distribution: 'shadcn', framework: 'react', enabled: true },
        getComponent: () => 'organization-sso-configuration',
      });

      await fetcher('https://example.com/my-org/identity-providers', { method: 'GET' }, undefined);

      const [, requestInit] = mockFetch.mock.calls[0]!;
      const header = (requestInit?.headers as Headers).get(HeaderName.Auth0Client);
      const decoded = JSON.parse(atob(header!));
      expect(decoded.component).toBe('organization-sso-configuration');
      expect(decoded.css).toBe('scoped');
      expect(decoded.distribution).toBe('shadcn');
    });

    it('returns a rejected promise when the custom fetcher throws straight away', async () => {
      const fetcher = createProxyFetcher({
        customFetcher: () => {
          throw new Error('cannot fetch');
        },
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });

      await expect(fetcher('https://example.com/api', undefined, undefined)).rejects.toThrow(
        'cannot fetch',
      );
    });

    it('uses custom fetcher when provided', async () => {
      const customFetcher = vi.fn().mockResolvedValue(new Response());
      const fetcher = createProxyFetcher({
        customFetcher,
        telemetry: defaultTelemetry,
        getComponent: mockGetComponent,
      });

      await fetcher('https://example.com/api', { method: 'GET' }, undefined);

      expect(customFetcher).toHaveBeenCalledWith(
        'https://example.com/api',
        expect.objectContaining({ method: 'GET' }),
        undefined,
      );
    });

    it('does not set Auth0-Client header when telemetry is disabled', async () => {
      const mockFetch = stubFetch();
      const fetcher = createProxyFetcher({
        telemetry: { ...defaultTelemetry, enabled: false },
        getComponent: mockGetComponent,
      });

      await fetcher('https://example.com/api', { method: 'GET' }, undefined);

      const [, requestInit] = mockFetch.mock.calls[0]!;
      expect((requestInit?.headers as Headers).get(HeaderName.Auth0Client)).toBeNull();
    });
  });

  describe('createSpaFetcher', () => {
    const mockFetchWithAuth = vi.fn().mockResolvedValue(new Response());
    const mockCreateFetcher = vi.fn().mockReturnValue({
      fetchWithAuth: mockFetchWithAuth,
    });

    const createSpaConfig = (): SpaAuthConfig => ({
      mode: 'spa',
      domain: TEST_DOMAIN,
      contextInterface: {
        ...createMockContextInterface(),
        createFetcher: mockCreateFetcher,
      },
    });

    beforeEach(() => {
      vi.clearAllMocks();
      mockCreateFetcher.mockReturnValue({
        fetchWithAuth: mockFetchWithAuth,
      });
    });

    it('calls createFetcher with correct dpopNonceId', () => {
      const config = createSpaConfig();
      const dpopNonceId = '__test_dpop_nonce__';

      createSpaFetcher(config, dpopNonceId, defaultTelemetry, mockGetComponent);

      expect(mockCreateFetcher).toHaveBeenCalledWith({ dpopNonceId });
    });

    it('sets Content-Type header to application/json when body is present', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        defaultTelemetry,
        mockGetComponent,
      );

      await fetcher('https://example.com/api', { method: 'POST', body: '{}' }, undefined);

      const [, requestInit] = mockFetchWithAuth.mock.calls[0]!;
      expect((requestInit?.headers as Headers).get(HeaderName.ContentType)).toBe(ContentType.JSON);
    });

    it('does not set Content-Type header when there is no body', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        defaultTelemetry,
        mockGetComponent,
      );

      await fetcher('https://example.com/api', { method: 'GET' }, undefined);

      const [, requestInit] = mockFetchWithAuth.mock.calls[0]!;
      expect((requestInit?.headers as Headers).get(HeaderName.ContentType)).toBeNull();
    });

    it('does not set Content-Type header for DELETE without body', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        defaultTelemetry,
        mockGetComponent,
      );

      await fetcher('https://example.com/api/resource/1', { method: 'DELETE' }, undefined);

      const [, requestInit] = mockFetchWithAuth.mock.calls[0]!;
      expect((requestInit?.headers as Headers).get(HeaderName.ContentType)).toBeNull();
    });

    it('preserves existing headers from init when adding Content-Type', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        defaultTelemetry,
        mockGetComponent,
      );
      const customHeaders = new Headers({ 'X-Custom': 'value' });

      await fetcher(
        'https://example.com/api',
        { method: 'POST', headers: customHeaders, body: '{}' },
        undefined,
      );

      const [, requestInit] = mockFetchWithAuth.mock.calls[0]!;
      const headers = requestInit?.headers as Headers;
      expect(headers.get('X-Custom')).toBe('value');
      expect(headers.get(HeaderName.ContentType)).toBe(ContentType.JSON);
    });

    it('preserves other init options when adding Content-Type header', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        defaultTelemetry,
        mockGetComponent,
      );
      const body = JSON.stringify({ data: 'test' });

      await fetcher(
        'https://example.com/api',
        { method: 'PUT', body, credentials: 'include' },
        undefined,
      );

      const [, requestInit] = mockFetchWithAuth.mock.calls[0]!;
      expect(requestInit?.method).toBe('PUT');
      expect(requestInit?.body).toBe(body);
      expect(requestInit?.credentials).toBe('include');
      expect((requestInit?.headers as Headers).get(HeaderName.ContentType)).toBe(ContentType.JSON);
    });

    it('delegates to SDK fetchWithAuth with scope and audience', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        defaultTelemetry,
        mockGetComponent,
      );

      await fetcher(
        'https://example.com/api',
        { method: 'POST', body: '{}' },
        { scope: ['read:org', 'write:org'], audience: 'https://tenant.auth0.com/api/' },
      );

      expect(mockFetchWithAuth).toHaveBeenCalledWith(
        'https://example.com/api',
        expect.objectContaining({ method: 'POST', body: '{}' }),
        { scope: ['read:org', 'write:org'], audience: 'https://tenant.auth0.com/api/' },
      );
    });

    it('handles undefined authParams', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        defaultTelemetry,
        mockGetComponent,
      );

      await fetcher('https://example.com/api', { method: 'GET' }, undefined);

      expect(mockFetchWithAuth).toHaveBeenCalledWith(
        'https://example.com/api',
        expect.objectContaining({ method: 'GET' }),
        { scope: undefined, audience: undefined },
      );
    });

    it('handles empty scope array', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        defaultTelemetry,
        mockGetComponent,
      );

      await fetcher('https://example.com/api', { method: 'GET' }, { scope: [] });

      expect(mockFetchWithAuth).toHaveBeenCalledWith(
        'https://example.com/api',
        expect.objectContaining({ method: 'GET' }),
        { scope: [], audience: undefined },
      );
    });

    it('handles undefined init parameter', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        defaultTelemetry,
        mockGetComponent,
      );

      await fetcher('https://example.com/api', undefined, { scope: ['read:users'] });

      expect(mockFetchWithAuth).toHaveBeenCalledWith(
        'https://example.com/api',
        expect.objectContaining({ headers: expect.any(Headers) }),
        {
          scope: ['read:users'],
          audience: undefined,
        },
      );
    });

    it('sets Auth0-Client telemetry header with SPA mode', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        { css: 'tailwind', distribution: 'npm', framework: 'react', enabled: true },
        () => 'user-mfa-management',
      );

      await fetcher('https://example.com/me/authentication-methods', { method: 'GET' }, undefined);

      const [, requestInit] = mockFetchWithAuth.mock.calls[0]!;
      const header = (requestInit?.headers as Headers).get(HeaderName.Auth0Client);
      expect(header).toBeTruthy();

      const decoded = JSON.parse(atob(header!));
      expect(decoded.is_proxy_mode).toBe(false);
      expect(decoded.component).toBe('user-mfa-management');
      expect(decoded.name).toBe('universal-components');
      expect(decoded.css).toBe('tailwind');
      expect(decoded.distribution).toBe('npm');
      expect(decoded.framework).toBe('react');
    });

    it('uses component from getComponent callback', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        { css: 'scoped', distribution: 'shadcn', framework: 'react', enabled: true },
        () => 'organization-domain-management',
      );

      await fetcher('https://example.com/my-org/domains', { method: 'GET' }, undefined);

      const [, requestInit] = mockFetchWithAuth.mock.calls[0]!;
      const header = (requestInit?.headers as Headers).get(HeaderName.Auth0Client);
      const decoded = JSON.parse(atob(header!));
      expect(decoded.component).toBe('organization-domain-management');
      expect(decoded.css).toBe('scoped');
      expect(decoded.distribution).toBe('shadcn');
    });

    it('does not set Auth0-Client header when telemetry is disabled', async () => {
      const config = createSpaConfig();
      const fetcher = createSpaFetcher(
        config,
        '__test_nonce__',
        { ...defaultTelemetry, enabled: false },
        mockGetComponent,
      );

      await fetcher('https://example.com/api', { method: 'GET' }, undefined);

      const [, requestInit] = mockFetchWithAuth.mock.calls[0]!;
      expect((requestInit?.headers as Headers).get(HeaderName.Auth0Client)).toBeNull();
    });
  });
  describe('token coordination', () => {
    const ACCOUNT_API = 'https://tenant.example.com/me/';
    const ORG_API = 'https://tenant.example.com/my-org/';

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    describe('createProxyFetcher', () => {
      it('lets requests for different APIs take turns', async () => {
        const firstResponse = createDeferred<Response>();
        const mockFetch = vi
          .fn()
          .mockReturnValueOnce(firstResponse.promise)
          .mockResolvedValue(new Response());
        vi.stubGlobal('fetch', mockFetch);
        const fetcher = createProxyFetcher({
          telemetry: defaultTelemetry,
          getComponent: mockGetComponent,
        });

        const account = fetcher('https://example.com/me/v1/a', undefined, {
          audience: ACCOUNT_API,
          scope: ['read:me:organizations'],
        });
        const org = fetcher('https://example.com/my-org/v1/b', undefined, {
          audience: ORG_API,
          scope: ['read:my_org:details'],
        });

        await vi.waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(1));
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(mockFetch).toHaveBeenCalledTimes(1);

        firstResponse.resolve(new Response());
        await Promise.all([account, org]);
        expect(mockFetch).toHaveBeenCalledTimes(2);
      });

      it('sends the scopes of the whole group on the first request of an API', async () => {
        const mockFetch = stubFetch();
        const fetcher = createProxyFetcher({
          telemetry: defaultTelemetry,
          getComponent: mockGetComponent,
        });

        await Promise.all([
          fetcher('https://example.com/me/v1/a', undefined, {
            audience: ACCOUNT_API,
            scope: ['read:me:organizations'],
          }),
          fetcher('https://example.com/me/v1/b', undefined, {
            audience: ACCOUNT_API,
            scope: ['read:me:factors'],
          }),
        ]);

        const scopeOf = (call: number) =>
          (mockFetch.mock.calls[call]![1]?.headers as Headers).get(AUTH0_SCOPE_HEADER);
        expect(scopeOf(0)).toBe('read:me:organizations read:me:factors');
        expect(scopeOf(1)).toBe('read:me:factors');
      });

      describe('when the token request queue is disabled', () => {
        it('sends every request right away with its own scope', () => {
          const mockFetch = vi.fn().mockReturnValue(new Promise<Response>(() => undefined));
          vi.stubGlobal('fetch', mockFetch);
          const fetcher = createProxyFetcher({
            telemetry: defaultTelemetry,
            getComponent: mockGetComponent,
            disableTokenRequestQueue: true,
          });

          void fetcher('https://example.com/me/v1/a', undefined, {
            audience: ACCOUNT_API,
            scope: ['read:me:organizations'],
          });
          void fetcher('https://example.com/my-org/v1/b', undefined, {
            audience: ORG_API,
            scope: ['read:my_org:details'],
          });
          void fetcher('https://example.com/me/v1/c', undefined, {
            audience: ACCOUNT_API,
            scope: ['read:me:factors'],
          });

          expect(mockFetch).toHaveBeenCalledTimes(3);
          const scopes = mockFetch.mock.calls.map(([, init]) =>
            (init?.headers as Headers).get(AUTH0_SCOPE_HEADER),
          );
          expect(scopes).toEqual([
            'read:me:organizations',
            'read:my_org:details',
            'read:me:factors',
          ]);
        });

        it('hands the custom fetcher the auth params it was given', async () => {
          const customFetcher = vi.fn().mockResolvedValue(new Response());
          const authParams = { audience: ACCOUNT_API, scope: ['read:me:organizations'] };
          const fetcher = createProxyFetcher({
            customFetcher,
            telemetry: defaultTelemetry,
            getComponent: mockGetComponent,
            disableTokenRequestQueue: true,
          });

          await fetcher('https://example.com/me/v1/a', undefined, authParams);

          expect(customFetcher.mock.calls[0]![2]).toBe(authParams);
        });
      });
    });

    describe('createSpaFetcher', () => {
      const mockCreateFetcher = vi.fn();

      beforeEach(() => {
        vi.clearAllMocks();
        mockCreateFetcher.mockReturnValue({ fetchWithAuth: vi.fn() });
      });

      it('gives the SDK a coordinated token function when the context can provide tokens', async () => {
        const getAccessTokenSilently = vi
          .fn()
          .mockResolvedValue({ access_token: 'cached', token_type: 'Bearer' });
        const config: SpaAuthConfig = {
          mode: 'spa',
          domain: TEST_DOMAIN,
          contextInterface: {
            ...createMockContextInterface(),
            createFetcher: mockCreateFetcher,
            getAccessTokenSilently,
          },
        };

        createSpaFetcher(config, '__test_nonce__', defaultTelemetry, mockGetComponent);

        const { getAccessToken, dpopNonceId } = mockCreateFetcher.mock.calls[0]![0];
        expect(dpopNonceId).toBe('__test_nonce__');
        await expect(
          getAccessToken({ audience: ORG_API, scope: ['read:my_org:details'] }),
        ).resolves.toEqual({ access_token: 'cached', token_type: 'Bearer' });
        expect(getAccessTokenSilently).toHaveBeenCalledWith(
          expect.objectContaining({ cacheMode: 'cache-only', detailedResponse: true }),
        );
      });

      it('leaves the SDK default when the context cannot provide tokens', () => {
        const config: SpaAuthConfig = {
          mode: 'spa',
          domain: TEST_DOMAIN,
          contextInterface: { ...createMockContextInterface(), createFetcher: mockCreateFetcher },
        };

        createSpaFetcher(config, '__test_nonce__', defaultTelemetry, mockGetComponent);

        expect(mockCreateFetcher).toHaveBeenCalledWith({ dpopNonceId: '__test_nonce__' });
      });

      it('leaves the SDK default when the token request queue is disabled', () => {
        const config: SpaAuthConfig = {
          mode: 'spa',
          domain: TEST_DOMAIN,
          contextInterface: {
            ...createMockContextInterface(),
            createFetcher: mockCreateFetcher,
            getAccessTokenSilently: vi.fn(),
          },
          disableTokenRequestQueue: true,
        };

        createSpaFetcher(config, '__test_nonce__', defaultTelemetry, mockGetComponent);

        expect(mockCreateFetcher).toHaveBeenCalledWith({ dpopNonceId: '__test_nonce__' });
      });
    });
  });
});
