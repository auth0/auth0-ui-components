'use client';

/**
 * TanStack Query provider wrapper.
 * @module query-provider
 * @internal
 */

import {
  getStatusCode,
  isMfaStepUpError,
  isNotifiableError,
} from '@auth0/universal-components-core';
import {
  MutationCache,
  type Query,
  QueryCache,
  QueryClient,
  QueryClientProvider as TanStackQueryClientProvider,
} from '@tanstack/react-query';
import {
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactElement,
  type ReactNode,
  type SetStateAction,
} from 'react';

import { showToast } from '@/components/auth0/shared/toast';
import { useCoreClient } from '@/hooks/shared/use-core-client';
import { GateKeeperContext } from '@/providers/gate-keeper-context';
import type { QueryCacheConfig } from '@/types/cache-types';
import type { QueryRetryConfig } from '@/types/retry-types';

/** Default cache configuration. */
export const DEFAULT_CACHE_CONFIG: Readonly<Required<QueryCacheConfig>> = {
  enabled: true,
  staleTime: 2 * 60 * 1000,
  gcTime: 5 * 60 * 1000,
  cacheTime: 5 * 60 * 1000,
  refetchOnWindowFocus: false,
};

/** The `QueryRetryConfig` branch that carries the retry sub-configs. */
type EnabledRetryConfig = Extract<QueryRetryConfig, { enabled?: true }>;

/** Fully-resolved retry configuration (no optional fields). */
export type ResolvedRetryConfig = {
  enabled: boolean;
  queries: Required<NonNullable<EnabledRetryConfig['queries']>>;
  mutations: Required<NonNullable<EnabledRetryConfig['mutations']>>;
};

/** Default retry configuration. */
export const DEFAULT_RETRY_CONFIG: Readonly<ResolvedRetryConfig> = {
  enabled: true,
  queries: {
    maxRetries: 3,
    maxRetryDelay: 30_000,
    backoffMultiplier: 2,
  },
  mutations: {
    maxRetries: 1,
  },
};

const DISABLED_CACHE_GC_TIME = 5 * 1000;

/**
 * Merges user config with defaults.
 * @param userConfig - User-provided cache config.
 * @returns The resolved cache configuration
 * @internal
 */
export function resolveCacheConfig(userConfig?: QueryCacheConfig): Required<QueryCacheConfig> {
  const merged: Required<QueryCacheConfig> = {
    ...DEFAULT_CACHE_CONFIG,
    ...userConfig,
  };

  if (!merged.enabled) {
    return {
      ...merged,
      staleTime: 0,
      gcTime: DISABLED_CACHE_GC_TIME,
      cacheTime: DISABLED_CACHE_GC_TIME,
    };
  }

  return merged;
}

/**
 * Merges user retry config with defaults.
 * @param userConfig - User-provided retry config.
 * @returns The resolved retry configuration
 * @internal
 */
export function resolveRetryConfig(userConfig?: QueryRetryConfig): ResolvedRetryConfig {
  const queries = userConfig && 'queries' in userConfig ? userConfig.queries : undefined;
  const mutations = userConfig && 'mutations' in userConfig ? userConfig.mutations : undefined;

  return {
    enabled: userConfig?.enabled ?? DEFAULT_RETRY_CONFIG.enabled,
    queries: {
      ...DEFAULT_RETRY_CONFIG.queries,
      ...queries,
    },
    mutations: {
      ...DEFAULT_RETRY_CONFIG.mutations,
      ...mutations,
    },
  };
}

/**
 * Returns true if a cached query has an error that GateKeeper should handle.
 * @param query - The cached query to check.
 * @returns Whether the query error should be intercepted by GateKeeper.
 */
function isGateKeeperError(query: Query): boolean {
  return !!query.state.error && !isNotifiableError(query.state.error);
}

/**
 * Returns true if an error is a server error (5xx).
 * @param error - The error from the failed request.
 * @returns Whether the server failed the request.
 */
function isServerError(error: unknown): boolean {
  return (getStatusCode(error) ?? 0) >= 500;
}

interface GateKeeperState {
  error: Error;
  onRetry: () => Promise<boolean>;
  source: 'query' | 'mutation';
}

/**
 * Creates a QueryClient with config and global GateKeeper error interception.
 * @param cacheConfig - Cache configuration.
 * @param retryConfig - Retry configuration.
 * @param setGateKeeperState - Setter for GateKeeper context state.
 * @param onMutationServerError - Called when a mutation fails with a server error (5xx).
 * @returns The configured QueryClient instance
 * @internal
 */
function createQueryClient(
  cacheConfig: Required<QueryCacheConfig>,
  retryConfig: ResolvedRetryConfig,
  setGateKeeperState: Dispatch<SetStateAction<GateKeeperState | null>>,
  onMutationServerError: () => void,
): QueryClient {
  const queryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (isNotifiableError(error)) return;
        const onRetry = async () => {
          await queryClient.refetchQueries({ predicate: isGateKeeperError });
          const stillFailing = queryClient.getQueryCache().getAll().some(isGateKeeperError);
          if (!stillFailing) setGateKeeperState(null);
          return !stillFailing;
        };
        setGateKeeperState({ error, source: 'query', onRetry });
      },
      onSuccess: () => {
        const stillFailing = queryClient
          .getQueryCache()
          .getAll()
          .filter((q) => q.getObserversCount() > 0)
          .some(isGateKeeperError);
        if (!stillFailing) {
          setGateKeeperState((current) => (current?.source === 'query' ? null : current));
        }
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, variables, _context, mutation) => {
        if (!isMfaStepUpError(error)) {
          // GateKeeper only replaces content for failed loads, and `handleError` skips 5xx because
          // they are not notifiable, so a failed save would otherwise show nothing.
          if (isServerError(error)) onMutationServerError();
          return;
        }
        const onRetry = async () => {
          try {
            await mutation.execute(variables);
            await queryClient.invalidateQueries();
            setGateKeeperState(null);
            return true;
          } catch {
            return false;
          }
        };
        setGateKeeperState({ error, source: 'mutation', onRetry });
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: cacheConfig.staleTime,
        gcTime: cacheConfig.gcTime,
        ...({ cacheTime: cacheConfig.cacheTime } as object),
        refetchOnWindowFocus: cacheConfig.refetchOnWindowFocus,
        retry: (failureCount, error) =>
          retryConfig.enabled &&
          !isMfaStepUpError(error) &&
          failureCount < retryConfig.queries.maxRetries,
        retryDelay: (attemptIndex: number) =>
          Math.min(
            1000 * retryConfig.queries.backoffMultiplier ** attemptIndex,
            retryConfig.queries.maxRetryDelay,
          ),
        refetchOnReconnect: true,
      },
      mutations: {
        retry: (failureCount, error) =>
          retryConfig.enabled &&
          !isMfaStepUpError(error) &&
          failureCount < retryConfig.mutations.maxRetries,
      },
    },
  });

  return queryClient;
}

/** Props for QueryProvider. */
export interface QueryProviderProps {
  children: ReactNode;
  /** Cache config, only read on mount. */
  cacheConfig?: QueryCacheConfig;
  /** Retry config, only read on mount. */
  retryConfig?: QueryRetryConfig;
}

/**
 * Internal TanStack Query provider wrapper.
 * @param props - Component props.
 * @param props.children - Child components.
 * @param props.cacheConfig - Cache configuration.
 * @param props.retryConfig - Retry configuration.
 * @returns The context provider component
 * @internal
 */
export function QueryProvider({
  children,
  cacheConfig,
  retryConfig,
}: QueryProviderProps): ReactElement {
  const [gateKeeperState, setGateKeeperState] = useState<GateKeeperState | null>(null);
  const { coreClient } = useCoreClient();
  // The client is created once, so read the latest core client (and its language) when the error happens.
  const coreClientRef = useRef(coreClient);
  coreClientRef.current = coreClient;

  const [queryClient] = useState(() =>
    createQueryClient(
      resolveCacheConfig(cacheConfig),
      resolveRetryConfig(retryConfig),
      setGateKeeperState,
      () => {
        const translator = coreClientRef.current?.i18nService.translator('common');
        if (!translator) return;
        showToast({ type: 'error', message: translator('error.generic') });
      },
    ),
  );

  const contextValue = useMemo(() => gateKeeperState ?? { error: null }, [gateKeeperState]);

  return (
    <GateKeeperContext.Provider value={contextValue}>
      <TanStackQueryClientProvider client={queryClient}>{children}</TanStackQueryClientProvider>
    </GateKeeperContext.Provider>
  );
}
