import { createMfaStepUpError as coreFailure } from '@auth0/universal-components-core';
import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, it, expect, vi } from 'vitest';

import { CoreClientContext } from '@/hooks/shared/use-core-client';
import { useGateKeeperContext } from '@/providers/gate-keeper-context';
import {
  QueryProvider,
  resolveCacheConfig,
  resolveRetryConfig,
  DEFAULT_CACHE_CONFIG,
  DEFAULT_RETRY_CONFIG,
} from '@/providers/query-provider';
import { createMockCoreClient } from '@/tests/utils/__mocks__/core/core-client.mocks';
import { mockToast } from '@/tests/utils/test-setup';

const { mockedShowToast } = mockToast();

describe('resolveCacheConfig', () => {
  it('should return default config when no user config provided', () => {
    const config = resolveCacheConfig();

    expect(config).toEqual(DEFAULT_CACHE_CONFIG);
  });

  it('should merge user config with defaults', () => {
    const userConfig = {
      staleTime: 120000,
    };

    const config = resolveCacheConfig(userConfig);

    expect(config).toEqual({
      ...DEFAULT_CACHE_CONFIG,
      staleTime: 120000,
    });
  });

  it('should set staleTime to 0 and gcTime to 5000 when caching is disabled', () => {
    const userConfig = {
      enabled: false,
    };

    const config = resolveCacheConfig(userConfig);

    expect(config.enabled).toBe(false);
    expect(config.staleTime).toBe(0);
    expect(config.gcTime).toBe(5000);
  });

  it('should preserve other user config values when caching is disabled', () => {
    const userConfig = {
      enabled: false,
      refetchOnWindowFocus: true,
    };

    const config = resolveCacheConfig(userConfig);

    expect(config.enabled).toBe(false);
    expect(config.staleTime).toBe(0);
    expect(config.gcTime).toBe(5000);
    expect(config.refetchOnWindowFocus).toBe(true);
  });

  it('should use user-provided gcTime when enabled is true', () => {
    const userConfig = {
      enabled: true,
      gcTime: 60000,
    };

    const config = resolveCacheConfig(userConfig);

    expect(config.gcTime).toBe(60000);
  });
});

describe('resolveRetryConfig', () => {
  it('should return default config when no user config provided', () => {
    const config = resolveRetryConfig();

    expect(config).toEqual(DEFAULT_RETRY_CONFIG);
  });

  it('should merge query config with defaults while preserving backoff/delay', () => {
    const config = resolveRetryConfig({ queries: { maxRetries: 0 } });

    expect(config.queries.maxRetries).toBe(0);
    expect(config.queries.maxRetryDelay).toBe(DEFAULT_RETRY_CONFIG.queries.maxRetryDelay);
    expect(config.queries.backoffMultiplier).toBe(DEFAULT_RETRY_CONFIG.queries.backoffMultiplier);
    expect(config.mutations.maxRetries).toBe(DEFAULT_RETRY_CONFIG.mutations.maxRetries);
  });

  it('should merge mutation config with defaults', () => {
    const config = resolveRetryConfig({ mutations: { maxRetries: 5 } });

    expect(config.mutations.maxRetries).toBe(5);
    expect(config.queries).toEqual(DEFAULT_RETRY_CONFIG.queries);
  });

  it('should set enabled to false while preserving default counts', () => {
    const config = resolveRetryConfig({ enabled: false });

    expect(config.enabled).toBe(false);
    expect(config.queries.maxRetries).toBe(DEFAULT_RETRY_CONFIG.queries.maxRetries);
    expect(config.mutations.maxRetries).toBe(DEFAULT_RETRY_CONFIG.mutations.maxRetries);
  });

  it('should preserve explicit zero counts without disabling', () => {
    const config = resolveRetryConfig({
      queries: { maxRetries: 0 },
      mutations: { maxRetries: 0 },
    });

    expect(config.enabled).toBe(true);
    expect(config.queries.maxRetries).toBe(0);
    expect(config.mutations.maxRetries).toBe(0);
  });
});

describe('QueryProvider', () => {
  const wrapper = ({ children }: React.PropsWithChildren) => (
    <QueryProvider>{children}</QueryProvider>
  );

  it('should render children', () => {
    const { result } = renderHook(() => useQueryClient(), { wrapper });

    expect(result.current).toBeInstanceOf(QueryClient);
  });

  it('should create a query client with default config', () => {
    const { result } = renderHook(() => useQueryClient(), { wrapper });

    const client = result.current;
    const defaultOptions = client.getDefaultOptions();

    expect(defaultOptions.queries?.staleTime).toBe(DEFAULT_CACHE_CONFIG.staleTime);
    expect(defaultOptions.queries?.gcTime).toBe(DEFAULT_CACHE_CONFIG.gcTime);
    expect(defaultOptions.queries?.refetchOnWindowFocus).toBe(
      DEFAULT_CACHE_CONFIG.refetchOnWindowFocus,
    );
  });

  it('should create a query client with custom cache config', () => {
    const customConfig = {
      staleTime: 120000,
      gcTime: 180000,
      refetchOnWindowFocus: true,
    };

    const { result } = renderHook(() => useQueryClient(), {
      wrapper: ({ children }) => (
        <QueryProvider cacheConfig={customConfig}>{children}</QueryProvider>
      ),
    });

    const client = result.current;
    const defaultOptions = client.getDefaultOptions();

    expect(defaultOptions.queries?.staleTime).toBe(120000);
    expect(defaultOptions.queries?.gcTime).toBe(180000);
    expect(defaultOptions.queries?.refetchOnWindowFocus).toBe(true);
  });

  it('should create a query client with caching disabled', () => {
    const disabledConfig = {
      enabled: false,
    };

    const { result } = renderHook(() => useQueryClient(), {
      wrapper: ({ children }) => (
        <QueryProvider cacheConfig={disabledConfig}>{children}</QueryProvider>
      ),
    });

    const client = result.current;
    const defaultOptions = client.getDefaultOptions();

    expect(defaultOptions.queries?.staleTime).toBe(0);
    expect(defaultOptions.queries?.gcTime).toBe(5000);
  });

  it('should maintain the same query client instance across re-renders', () => {
    const { result, rerender } = renderHook(() => useQueryClient(), { wrapper });

    const firstClient = result.current;
    rerender();
    const secondClient = result.current;

    expect(firstClient).toBe(secondClient);
  });

  it('should set refetchOnReconnect to true', () => {
    const { result } = renderHook(() => useQueryClient(), { wrapper });

    const client = result.current;
    const defaultOptions = client.getDefaultOptions();

    expect(defaultOptions.queries?.refetchOnReconnect).toBe(true);
  });

  it('should configure retry with exponential backoff', () => {
    const { result } = renderHook(() => useQueryClient(), { wrapper });

    const client = result.current;
    const defaultOptions = client.getDefaultOptions();

    const retryFn = defaultOptions.queries?.retry as (
      failureCount: number,
      error: unknown,
    ) => boolean;
    expect(typeof retryFn).toBe('function');
    expect(retryFn(0, new Error('test'))).toBe(true);
    expect(retryFn(2, new Error('test'))).toBe(true);
    expect(retryFn(3, new Error('test'))).toBe(false);
    expect(typeof defaultOptions.queries?.retryDelay).toBe('function');
  });

  it('should configure mutations with retry', () => {
    const { result } = renderHook(() => useQueryClient(), { wrapper });

    const client = result.current;
    const defaultOptions = client.getDefaultOptions();

    const retryFn = defaultOptions.mutations?.retry;
    expect(typeof retryFn).toBe('function');
    expect((retryFn as Function)(0, new Error('server error'))).toBe(true);
    expect((retryFn as Function)(1, new Error('server error'))).toBe(false);
    expect((retryFn as Function)(0, coreFailure('cancelled'))).toBe(false);
  });

  it('should disable query and mutation retries when retryConfig is disabled', () => {
    const { result } = renderHook(() => useQueryClient(), {
      wrapper: ({ children }) => (
        <QueryProvider retryConfig={{ enabled: false }}>{children}</QueryProvider>
      ),
    });

    const defaultOptions = result.current.getDefaultOptions();

    const queryRetry = defaultOptions.queries?.retry as (
      failureCount: number,
      error: unknown,
    ) => boolean;
    const mutationRetry = defaultOptions.mutations?.retry as (
      failureCount: number,
      error: unknown,
    ) => boolean;

    expect(queryRetry(0, new Error('test'))).toBe(false);
    expect(mutationRetry(0, new Error('test'))).toBe(false);
  });

  it('should honor custom retry counts from retryConfig', () => {
    const { result } = renderHook(() => useQueryClient(), {
      wrapper: ({ children }) => (
        <QueryProvider retryConfig={{ queries: { maxRetries: 1 }, mutations: { maxRetries: 2 } }}>
          {children}
        </QueryProvider>
      ),
    });

    const defaultOptions = result.current.getDefaultOptions();

    const queryRetry = defaultOptions.queries?.retry as (
      failureCount: number,
      error: unknown,
    ) => boolean;
    const mutationRetry = defaultOptions.mutations?.retry as (
      failureCount: number,
      error: unknown,
    ) => boolean;

    expect(queryRetry(0, new Error('test'))).toBe(true);
    expect(queryRetry(1, new Error('test'))).toBe(false);
    expect(mutationRetry(1, new Error('test'))).toBe(true);
    expect(mutationRetry(2, new Error('test'))).toBe(false);
  });
});

describe('QueryProvider GateKeeper integration', () => {
  const wrapper = ({ children }: React.PropsWithChildren) => (
    <QueryProvider>{children}</QueryProvider>
  );
  const serverError = Object.assign(new Error('Server Error'), { status: 500 });
  const stepUpFailure = coreFailure('unavailable');

  it('should provide initial gate keeper state with no error', () => {
    const { result } = renderHook(() => useGateKeeperContext(), { wrapper });

    expect(result.current.error).toBeNull();
    expect(result.current.onRetry).toBeUndefined();
  });

  it('should set gate keeper error when a 5xx query error occurs', async () => {
    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        useQuery({
          queryKey: ['gk-5xx'],
          queryFn: () => Promise.reject(serverError),
          retry: false,
        });
        return { gkCtx };
      },
      { wrapper },
    );

    await waitFor(() => expect(result.current.gkCtx.error).toBe(serverError));
    expect(result.current.gkCtx.onRetry).toBeDefined();
  });

  it('should set gate keeper error when a query fails because the step-up failed', async () => {
    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        useQuery({
          queryKey: ['gk-mfa-query'],
          queryFn: () => Promise.reject(stepUpFailure),
          retry: false,
        });
        return { gkCtx };
      },
      { wrapper },
    );

    await waitFor(() => expect(result.current.gkCtx.error).toBe(stepUpFailure));
  });

  it('shows the failure, and fetches once, when an SDK client wrapped the failed step-up', async () => {
    const wrapped = new Error('request failed', { cause: stepUpFailure });
    const queryFn = vi.fn<() => Promise<string>>().mockRejectedValue(wrapped);
    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        useQuery({ queryKey: ['gk-wrapped-step-up'], queryFn });
        return { gkCtx };
      },
      { wrapper },
    );

    await waitFor(() => expect(result.current.gkCtx.error).toBe(wrapped));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it('should not set gate keeper error for notifiable errors (4xx)', async () => {
    const clientError = Object.assign(new Error('Not Found'), { status: 404 });

    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        const query = useQuery({
          queryKey: ['gk-4xx'],
          queryFn: () => Promise.reject(clientError),
          retry: false,
        });
        return { gkCtx, query };
      },
      { wrapper },
    );

    await waitFor(() => expect(result.current.query.isError).toBe(true));
    expect(result.current.gkCtx.error).toBeNull();
  });

  it('should clear gate keeper state after successful query retry', async () => {
    let fail = true;

    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        useQuery({
          queryKey: ['gk-retry-success'],
          queryFn: () => (fail ? Promise.reject(serverError) : Promise.resolve('ok')),
          retry: false,
        });
        return { gkCtx };
      },
      { wrapper },
    );

    await waitFor(() => expect(result.current.gkCtx.error).toBe(serverError));

    fail = false;
    const success = await act(() => result.current.gkCtx.onRetry?.());

    expect(success).toBe(true);
    await waitFor(() => expect(result.current.gkCtx.error).toBeNull());
  });

  it('should keep gate keeper state when query retry still fails', async () => {
    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        useQuery({
          queryKey: ['gk-retry-fail'],
          queryFn: () => Promise.reject(serverError),
          retry: false,
        });
        return { gkCtx };
      },
      { wrapper },
    );

    await waitFor(() => expect(result.current.gkCtx.error).toBe(serverError));

    const success = await act(() => result.current.gkCtx.onRetry?.());

    expect(success).toBe(false);
    expect(result.current.gkCtx.error).not.toBeNull();
  });

  it('should set gate keeper error when a mutation fails because the step-up failed', async () => {
    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        const mutation = useMutation({
          mutationFn: () => Promise.reject(stepUpFailure),
        });
        return { gkCtx, mutation };
      },
      { wrapper },
    );

    act(() => result.current.mutation.mutate());

    await waitFor(() => expect(result.current.gkCtx.error).toBe(stepUpFailure));
    expect(result.current.gkCtx.onRetry).toBeDefined();
  });

  it('keeps a failed mutation recoverable when an unrelated query succeeds', async () => {
    let finishQuery!: (value: string) => void;
    const queryResult = new Promise<string>((resolve) => {
      finishQuery = resolve;
    });
    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        const mutation = useMutation({ mutationFn: () => Promise.reject(stepUpFailure) });
        const query = useQuery({ queryKey: ['unrelated'], queryFn: () => queryResult });
        return { gkCtx, mutation, query };
      },
      { wrapper },
    );
    act(() => result.current.mutation.mutate());
    await waitFor(() => expect(result.current.gkCtx.error).toBe(stepUpFailure));

    await act(async () => finishQuery('ok'));

    await waitFor(() => expect(result.current.query.data).toBe('ok'));
    expect(result.current.gkCtx.error).toBe(stepUpFailure);
    expect(result.current.gkCtx.onRetry).toBeDefined();
  });

  it('should not set gate keeper error for non-MFA mutation errors', async () => {
    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        const mutation = useMutation({
          mutationFn: () => Promise.reject(serverError),
          retry: false,
        });
        return { gkCtx, mutation };
      },
      { wrapper },
    );

    act(() => result.current.mutation.mutate());

    await waitFor(() => expect(result.current.mutation.isError).toBe(true));
    expect(result.current.gkCtx.error).toBeNull();
  });

  it('should clear gate keeper state after successful mutation retry', async () => {
    let fail = true;

    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        const mutation = useMutation({
          mutationFn: () => (fail ? Promise.reject(stepUpFailure) : Promise.resolve('ok')),
          retry: false,
        });
        return { gkCtx, mutation };
      },
      { wrapper },
    );

    act(() => result.current.mutation.mutate());
    await waitFor(() => expect(result.current.gkCtx.error).toBe(stepUpFailure));

    fail = false;
    const success = await act(() => result.current.gkCtx.onRetry?.());

    expect(success).toBe(true);
    await waitFor(() => expect(result.current.gkCtx.error).toBeNull());
  });

  it('should return false from mutation onRetry when retry still fails', async () => {
    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        const mutation = useMutation({
          mutationFn: () => Promise.reject(stepUpFailure),
          retry: false,
        });
        return { gkCtx, mutation };
      },
      { wrapper },
    );

    act(() => result.current.mutation.mutate());
    await waitFor(() => expect(result.current.gkCtx.error).toBeDefined());

    const success = await act(() => result.current.gkCtx.onRetry?.());

    expect(success).toBe(false);
  });
});

describe('QueryProvider mutation server errors', () => {
  const coreClient = createMockCoreClient();
  const wrapper = ({ children }: React.PropsWithChildren) => (
    <CoreClientContext.Provider value={{ coreClient }}>
      <QueryProvider>{children}</QueryProvider>
    </CoreClientContext.Provider>
  );
  const apiError = (status: number) => Object.assign(new Error(`HTTP ${status}`), { status });

  beforeEach(() => {
    mockedShowToast.mockClear();
  });

  const renderFailingMutation = (error: unknown) =>
    renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        const mutation = useMutation({ mutationFn: () => Promise.reject(error), retry: false });
        return { gkCtx, mutation };
      },
      { wrapper },
    );

  it.each([500, 503])(
    'shows the generic error toast when a mutation fails with %s',
    async (status) => {
      const { result } = renderFailingMutation(apiError(status));

      act(() => result.current.mutation.mutate());

      await waitFor(() => expect(result.current.mutation.isError).toBe(true));
      expect(mockedShowToast).toHaveBeenCalledTimes(1);
      expect(mockedShowToast).toHaveBeenCalledWith({ type: 'error', message: 'error.generic' });
      expect(result.current.gkCtx.error).toBeNull();
    },
  );

  it('leaves 4xx mutation errors to the component', async () => {
    const { result } = renderFailingMutation(apiError(403));

    act(() => result.current.mutation.mutate());

    await waitFor(() => expect(result.current.mutation.isError).toBe(true));
    expect(mockedShowToast).not.toHaveBeenCalled();
  });

  it('sends a failed step-up to GateKeeper without a toast', async () => {
    const stepUpFailure = coreFailure('unavailable');
    const { result } = renderFailingMutation(stepUpFailure);

    act(() => result.current.mutation.mutate());

    await waitFor(() => expect(result.current.gkCtx.error).toBe(stepUpFailure));
    expect(mockedShowToast).not.toHaveBeenCalled();
  });

  it('does not toast for a 5xx query error, which GateKeeper shows', async () => {
    const { result } = renderHook(
      () => {
        const gkCtx = useGateKeeperContext();
        useQuery({
          queryKey: ['server-error-query'],
          queryFn: () => Promise.reject(apiError(500)),
          retry: false,
        });
        return { gkCtx };
      },
      { wrapper },
    );

    await waitFor(() => expect(result.current.gkCtx.error).not.toBeNull());
    expect(mockedShowToast).not.toHaveBeenCalled();
  });
});
