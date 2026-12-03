import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { SsoProviderEdit } from '@/components/auth0/my-organization/sso-provider-edit';
import * as useIdpConfigModule from '@/hooks/my-organization/shared/services/use-idp-config-service';
import * as useCoreClientModule from '@/hooks/shared/use-core-client';
import { createMockIdentityProvider } from '@/tests/utils/__mocks__/my-organization/domain-management/domain.mocks';
import { createMockUseIdpConfig } from '@/tests/utils/__mocks__/my-organization/idp-management/idp-config.mocks';
import { createMockSsoProviderEditProps } from '@/tests/utils/__mocks__/my-organization/idp-management/sso-provider-edit/sso-provider-edit.mocks';
import { renderWithProviders } from '@/tests/utils/test-provider';
import { mockCore, mockToast } from '@/tests/utils/test-setup';

mockToast();
const { initMockCoreClient } = mockCore();

type Strategy = 'oidc' | 'okta' | 'google-apps' | 'waad' | 'samlp' | 'adfs' | 'pingfederate';

describe('SsoProviderEdit saving with a client secret the API never returns', () => {
  let mockCoreClient: ReturnType<typeof initMockCoreClient>;

  const providerFor = (strategy: Strategy, accessLevel: 'limited' | 'full' = 'limited') => {
    const common = {
      access_level: accessLevel,
      show_as_button: false,
      assign_membership_on_login: false,
    };

    switch (strategy) {
      case 'oidc':
        return createMockIdentityProvider({
          ...common,
          strategy,
          options: {
            type: 'back_channel',
            client_id: 'client-id',
            discovery_url: 'https://idp.example.com/.well-known/openid-configuration',
          },
        });
      case 'okta':
        return createMockIdentityProvider({
          ...common,
          strategy,
          options: { domain: 'idp.example.com', client_id: 'client-id' },
        });
      case 'google-apps':
        return createMockIdentityProvider({
          ...common,
          strategy,
          options: { domain: 'idp.example.com', client_id: 'client-id' },
        });
      case 'samlp':
        return createMockIdentityProvider({ ...common, strategy, options: {} });
      case 'adfs':
        return createMockIdentityProvider({ ...common, strategy, options: {} });
      case 'pingfederate':
        return createMockIdentityProvider({
          ...common,
          strategy,
          options: { pingFederateBaseUrl: 'https://pf.example.com' },
        });
      case 'waad':
        return createMockIdentityProvider({
          ...common,
          strategy,
          options: { tenant_domain: 'idp.example.com', client_id: 'client-id' },
        });
    }
  };

  const renderEdit = (strategy: Strategy, accessLevel: 'limited' | 'full' = 'limited') => {
    const organizationApi = mockCoreClient.getMyOrganizationApiClient().organization;
    const provider = providerFor(strategy, accessLevel);
    Object.defineProperty(organizationApi, 'identityProviders', {
      value: {
        ...organizationApi.identityProviders,
        get: vi.fn().mockResolvedValue(provider),
        update: vi.fn().mockResolvedValue(provider),
      },
      writable: true,
      configurable: true,
    });

    renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
    return organizationApi.identityProviders.update as ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockCoreClient = initMockCoreClient();
    vi.spyOn(useCoreClientModule, 'useCoreClient').mockReturnValue({ coreClient: mockCoreClient });
    vi.spyOn(useIdpConfigModule, 'useIdpConfig').mockReturnValue(createMockUseIdpConfig());
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe.each([
    ['OIDC Back Channel', 'oidc'],
    ['Okta', 'okta'],
    ['Google Workspace', 'google-apps'],
    ['Azure AD', 'waad'],
    ['SAML', 'samlp'],
    ['ADFS', 'adfs'],
    ['PingFederate', 'pingfederate'],
  ] as const)('on a %s provider', (_name, strategy) => {
    it('saves a changed login setting without asking for the secret, and sends no connection settings', async () => {
      const user = userEvent.setup();
      const update = renderEdit(strategy);

      await user.click(
        await screen.findByRole('checkbox', { name: 'fields.common.show_as_button.label' }),
      );
      await user.click(screen.getByRole('button', { name: 'submit_button_label' }));

      await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
      const [, payload] = update.mock.calls[0]!;
      expect(payload).toEqual({ show_as_button: true, assign_membership_on_login: false });
      expect(document.querySelector('[aria-invalid="true"]')).toBeNull();
    });
  });
  it('still asks for the secret with full access, where the admin can fill it in', async () => {
    const user = userEvent.setup();
    const update = renderEdit('oidc', 'full');

    await user.click(
      await screen.findByRole('checkbox', { name: 'fields.common.show_as_button.label' }),
    );
    await user.click(screen.getByRole('button', { name: 'submit_button_label' }));

    await waitFor(() => expect(document.querySelector('[aria-invalid="true"]')).not.toBeNull());
    expect(update).not.toHaveBeenCalled();
  });
});
