import {
  createMfaStepUpMachine,
  type CoreClientInterface,
  type AuthDetails,
  type MfaApiClient,
} from '@auth0/universal-components-core';
import { vi } from 'vitest';

import { createMockAuth } from '@/tests/utils/__mocks__/core/auth.mocks';
import { createMockI18nService } from '@/tests/utils/__mocks__/core/i18n-service.mocks';
import { createMockUserOrganizationsPage } from '@/tests/utils/__mocks__/my-account/organization-management/organization-table.mocks';
import {
  createMockAvailableFactors,
  createMockEmptyAuthenticationMethods,
} from '@/tests/utils/__mocks__/my-account/user-mfa-management/user-mfa-management.mocks';
import { createMockIdentityProvider } from '@/tests/utils/__mocks__/my-organization/domain-management/domain.mocks';
import {
  createMockIdpInstructions,
  createMockIdpProvisioningInstructions,
} from '@/tests/utils/__mocks__/my-organization/idp-management/idp-instructions.mocks';
import {
  createMockInvitation,
  createMockListUserStoresResponse,
  createMockRoles,
} from '@/tests/utils/__mocks__/my-organization/member-management/invitation.mocks';
import { createMockOrganization } from '@/tests/utils/__mocks__/my-organization/organization-management/organization-details.mocks';

const createMockMyAccountApiService = (): CoreClientInterface['myAccountApiClient'] => {
  const service = {
    factors: {
      list: vi.fn().mockResolvedValue(createMockAvailableFactors()),
    },
    authenticationMethods: {
      list: vi.fn().mockResolvedValue(createMockEmptyAuthenticationMethods()),
      create: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue(undefined),
      verify: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
    },
    mfa: {
      fetchFactors: vi.fn().mockResolvedValue([]),
    },
    organizations: {
      list: vi.fn().mockResolvedValue(createMockUserOrganizationsPage([])),
      create: vi.fn().mockResolvedValue({ id: 'org_new123', name: 'new-org' }),
    },
  } as unknown as NonNullable<CoreClientInterface['myAccountApiClient']>;
  return service;
};

const createMockMyOrgApiService = (): CoreClientInterface['myOrganizationApiClient'] => {
  const mockOrganization = createMockOrganization();
  const mockProvider = createMockIdentityProvider();

  const service = {
    organizationDetails: {
      get: vi.fn().mockResolvedValue(mockOrganization),
      update: vi.fn().mockResolvedValue(mockOrganization),
    },
    organization: {
      delete: vi.fn().mockResolvedValue(undefined),
      identityProviders: {
        list: vi.fn().mockResolvedValue({ identity_providers: [mockProvider] }),
        get: vi.fn().mockResolvedValue(mockProvider),
        create: vi.fn().mockResolvedValue({}),
        update: vi.fn().mockResolvedValue({}),
        delete: vi.fn().mockResolvedValue(undefined),
        detach: vi.fn().mockResolvedValue(undefined),
        domains: {
          create: vi.fn().mockResolvedValue(undefined),
          delete: vi.fn().mockResolvedValue(undefined),
        },
        tests: {
          create: vi.fn().mockResolvedValue({
            id: 'cnt_1111111111111111111111',
            status: 'in_progress',
            test_url: 'https://example.auth0.com/try-connection?token=test',
            created_at: '2026-11-03T00:00:00.000Z',
            expires_at: '2026-11-03T05:00:00.000Z',
          }),
          get: vi.fn().mockResolvedValue({
            id: 'cnt_1111111111111111111111',
            status: 'in_progress',
            created_at: '2026-11-03T00:00:00.000Z',
            expires_at: '2026-11-03T05:00:00.000Z',
          }),
        },
        provisioning: {
          get: vi.fn().mockRejectedValue({ status: 404 }),
          create: vi.fn().mockResolvedValue({}),
          delete: vi.fn().mockResolvedValue(undefined),
        },
      },
      invitations: {
        list: vi.fn().mockResolvedValue({
          data: [createMockInvitation()],
          response: { next: null },
        }),
        get: vi.fn().mockResolvedValue(createMockInvitation()),
        create: vi.fn().mockResolvedValue([createMockInvitation()]),
        delete: vi.fn().mockResolvedValue(undefined),
        roles: {
          list: vi.fn().mockResolvedValue({ roles: createMockRoles() }),
        },
      },
      userStores: {
        list: vi.fn().mockResolvedValue(createMockListUserStoresResponse()),
      },
      roles: {
        list: vi.fn().mockResolvedValue({
          data: [{ id: 'rol_admin', name: 'admin', description: 'Admin role' }],
          response: { next: null },
        }),
      },
      domains: {
        list: vi.fn().mockResolvedValue([]),
        create: vi.fn().mockResolvedValue({}),
        update: vi.fn().mockResolvedValue({}),
        delete: vi.fn().mockResolvedValue(undefined),
        verify: {
          create: vi.fn().mockResolvedValue({ status: 'verified' }),
        },
        identityProviders: {
          get: vi.fn().mockResolvedValue({ identity_providers: [] }),
        },
      },
      configuration: {
        get: vi.fn().mockResolvedValue({
          allowed_strategies: [
            'samlp',
            'oidc',
            'adfs',
            'waad',
            'google-apps',
            'pingfederate',
            'okta',
          ],
          connection_deletion_behavior: 'allow',
        }),
        identityProviders: {
          get: vi.fn().mockResolvedValue({
            strategies: {
              samlp: {
                enabled_features: ['provisioning'],
                provisioning_methods: ['scim'],
              },
              oidc: {
                enabled_features: [],
                provisioning_methods: [],
              },
            },
          }),
        },
        identityProviderInstructions: {
          get: vi.fn().mockImplementation(async (strategy) => createMockIdpInstructions(strategy)),
        },
        identityProviderProvisioningInstructions: {
          get: vi
            .fn()
            .mockImplementation(async (strategy) =>
              createMockIdpProvisioningInstructions(strategy),
            ),
        },
      },
      members: {
        list: vi.fn().mockResolvedValue({ data: [], response: { next: null, total: 0 } }),
        get: vi.fn().mockResolvedValue({
          user_id: 'auth0|123234235',
          name: 'Test User',
          email: 'test@example.com',
          created_at: '2025-01-01T00:00:00.000Z',
          last_login: '2025-01-01T00:00:00.000Z',
        }),
        roles: {
          list: vi.fn().mockResolvedValue({ roles: [] }),
          assign: vi.fn().mockResolvedValue({}),
          unassign: vi.fn().mockResolvedValue({}),
        },
      },
      memberships: {
        deleteMemberships: vi.fn().mockResolvedValue(undefined),
      },
    },
  } as unknown as NonNullable<CoreClientInterface['myOrganizationApiClient']>;
  return service;
};

export const createMockMfaApiClient = (): MfaApiClient => ({
  getAuthenticators: vi.fn().mockResolvedValue([]),
  enroll: vi.fn().mockResolvedValue({}),
  challenge: vi.fn().mockResolvedValue({ challengeType: 'oob', oobCode: 'oob-1' }),
  verify: vi.fn().mockResolvedValue({}),
});

export const createMockCoreClient = (
  authDetails?: Partial<AuthDetails>,
  mfaStepUpApiClient: MfaApiClient = createMockMfaApiClient(),
  mfaStepUpOptions: { verifiedDelayMs?: number } = {},
): CoreClientInterface => {
  const mockMyAccountApiService = createMockMyAccountApiService();
  const mockMyOrgApiService = createMockMyOrgApiService();
  const mockAuth = createMockAuth(authDetails);
  return {
    auth: mockAuth,
    i18nService: createMockI18nService(),
    myAccountApiClient: mockMyAccountApiService as CoreClientInterface['myAccountApiClient'],
    myOrganizationApiClient: mockMyOrgApiService as CoreClientInterface['myOrganizationApiClient'],
    getMyAccountApiClient: vi.fn(
      () => mockMyAccountApiService,
    ) as CoreClientInterface['getMyAccountApiClient'],
    getMyOrganizationApiClient: vi.fn(
      () => mockMyOrgApiService,
    ) as CoreClientInterface['getMyOrganizationApiClient'],
    createMfaStepUpMachine: vi.fn((options) =>
      createMfaStepUpMachine({
        verifiedDelayMs: 0,
        ...mfaStepUpOptions,
        ...options,
        apiClient: mfaStepUpApiClient,
        isProxyMode: false,
      }),
    ) as CoreClientInterface['createMfaStepUpMachine'],
    getPermissionApiClient: vi.fn().mockReturnValue({
      getPermissions: vi.fn().mockResolvedValue([]),
    }) as CoreClientInterface['getPermissionApiClient'],
    isProxyMode: () => false,
    getDomain: () => mockAuth.domain ?? mockAuth.contextInterface?.getConfiguration()?.domain,
  };
};
