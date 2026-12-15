import type { IdpKnownResponse } from '@auth0/universal-components-core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { SsoProviderEdit } from '@/components/auth0/my-organization/sso-provider-edit';
import * as useCoreClientModule from '@/hooks/shared/use-core-client';
import {
  createMockIdentityProvider,
  createMockIdentityProviderWithoutProvisioning,
} from '@/tests/utils/__mocks__/my-organization/domain-management/domain.mocks';
import { createMockIdpConfiguration } from '@/tests/utils/__mocks__/my-organization/idp-management/idp-config.mocks';
import {
  createMockBackButton,
  createMockEnableProviderAction,
  createMockSsoActions,
  createMockSsoProviderEditProps,
} from '@/tests/utils/__mocks__/my-organization/idp-management/sso-provider-edit/sso-provider-edit.mocks';
import { renderWithProviders } from '@/tests/utils/test-provider';
import { mockCore, mockToast } from '@/tests/utils/test-setup';

mockToast();
const { initMockCoreClient } = mockCore();

const waitForComponentToLoad = async () => {
  return await waitFor(() => {
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
  });
};

describe('SsoProviderEdit', () => {
  const mockProvider = createMockIdentityProvider();
  let mockCoreClient: ReturnType<typeof initMockCoreClient>;

  beforeEach(() => {
    vi.clearAllMocks();

    mockCoreClient = initMockCoreClient();

    // Ensure domains API returns an array
    const organizationApi = mockCoreClient.getMyOrganizationApiClient().organization;
    Object.defineProperty(organizationApi, 'domains', {
      value: {
        getAll: vi.fn().mockResolvedValue([]),
        create: vi.fn().mockResolvedValue({}),
        delete: vi.fn().mockResolvedValue({}),
      },
      writable: true,
      configurable: true,
    });

    // Ensure identity providers API returns proper data
    Object.defineProperty(organizationApi, 'identityProviders', {
      value: {
        ...organizationApi.identityProviders,
        get: vi.fn().mockResolvedValue(mockProvider),
        update: vi.fn().mockResolvedValue(mockProvider),
        delete: vi.fn().mockResolvedValue({}),
      },
      writable: true,
      configurable: true,
    });

    vi.spyOn(useCoreClientModule, 'useCoreClient').mockReturnValue({
      coreClient: mockCoreClient,
    });
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('schema', () => {
    describe('when user updates provider', () => {
      it('should render with schema prop', async () => {
        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();

        // Component renders successfully with default props
        expect(screen.getByText(/tabs.sso.name/i)).toBeInTheDocument();
      });
    });
  });

  describe('customMessages', () => {
    describe('when using custom message on header', () => {
      it('should use provider display name as title', async () => {
        const customMessages = {
          header: {
            back_button_text: 'Go Back',
          },
        };

        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ customMessages })} />,
        );

        await waitForComponentToLoad();
        // Header uses provider display_name or name
        expect(screen.getByText(mockProvider.display_name!)).toBeInTheDocument();
      });
    });

    describe('when using custom messages for the SSO tab', () => {
      it('should apply the text at tabs.sso.content to the access banner and the tab heading', async () => {
        const organizationApi = mockCoreClient.getMyOrganizationApiClient().organization;
        vi.mocked(organizationApi.identityProviders.get).mockResolvedValue({
          ...mockProvider,
          access_level: 'readonly',
        });
        const customMessages = {
          tabs: {
            sso: {
              content: {
                title: 'Custom tab title',
                description: 'Custom tab description',
                access_alerts: { readonly: 'Custom read-only text' },
              },
            },
          },
        };

        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ customMessages })} />,
        );

        expect(await screen.findByText('Custom read-only text')).toBeInTheDocument();
        expect(screen.getByText('Custom tab title')).toBeInTheDocument();
        expect(screen.getByText('Custom tab description')).toBeInTheDocument();
      });

      it('should apply the text at tabs.sso.content to the limited access banner', async () => {
        const organizationApi = mockCoreClient.getMyOrganizationApiClient().organization;
        vi.mocked(organizationApi.identityProviders.get).mockResolvedValue({
          ...mockProvider,
          access_level: 'limited',
        });
        const customMessages = {
          tabs: { sso: { content: { access_alerts: { limited: 'Custom limited text' } } } },
        };

        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ customMessages })} />,
        );

        expect(await screen.findByText('Custom limited text')).toBeInTheDocument();
      });
    });
  });

  describe('styling', () => {
    describe('styling.classes', () => {
      describe('when classes are provided for SsoProviderEdit-tabs', () => {
        it('should apply the custom class to SsoProviderEdit-tabs', async () => {
          const customStyling = {
            variables: { common: {}, light: {}, dark: {} },
            classes: {
              'SsoProviderEdit-tabs': 'custom-tabs-class',
            },
          };

          const { container } = renderWithProviders(
            <SsoProviderEdit {...createMockSsoProviderEditProps({ styling: customStyling })} />,
          );

          await waitForComponentToLoad();

          const tabsElement = container.querySelector('.custom-tabs-class');
          expect(tabsElement).toBeInTheDocument();
        });
      });
    });
  });

  describe('hideHeader', () => {
    describe('when is false', () => {
      it('should render the header with provider name', async () => {
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ hideHeader: false })} />,
        );

        await waitForComponentToLoad();

        expect(screen.getByText(mockProvider.display_name!)).toBeInTheDocument();
      });
    });

    describe('when is true', () => {
      it('should not render the header', async () => {
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ hideHeader: true })} />,
        );

        await waitForComponentToLoad();

        // Header with provider display name should not be present
        expect(screen.queryByText(mockProvider.display_name!)).not.toBeInTheDocument();
      });
    });
  });

  describe('readOnly', () => {
    describe('when is true', () => {
      it('should disable delete and remove buttons', async () => {
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ readOnly: true })} />,
        );

        await waitForComponentToLoad();

        // Check for delete button (should be disabled)
        const deleteButtons = screen.queryAllByRole('button', {
          name: /delete_button_label/i,
        });
        deleteButtons.forEach((button) => {
          expect(button).toBeDisabled();
        });

        // Check for remove button (should be disabled)
        const removeButtons = screen.queryAllByRole('button', {
          name: /remove_button_label/i,
        });
        removeButtons.forEach((button) => {
          expect(button).toBeDisabled();
        });
      });

      it('should not render the form save button', async () => {
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ readOnly: true })} />,
        );

        await waitForComponentToLoad();

        expect(
          screen.queryByRole('button', { name: /submit_button_label/i }),
        ).not.toBeInTheDocument();
      });

      it('should not render the enable/disable provider toggle', async () => {
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ readOnly: true })} />,
        );

        await waitForComponentToLoad();

        expect(screen.queryByRole('switch')).not.toBeInTheDocument();
      });
    });

    describe('when is false', () => {
      it('should enable delete and remove buttons', async () => {
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ readOnly: false })} />,
        );

        await waitForComponentToLoad();

        // Check for delete button (should be enabled)
        const deleteButtons = screen.queryAllByRole('button', {
          name: /delete_button_label/i,
        });
        deleteButtons.forEach((button) => {
          expect(button).not.toBeDisabled();
        });

        // Check for remove button (should be enabled)
        const removeButtons = screen.queryAllByRole('button', {
          name: /remove_button_label/i,
        });
        removeButtons.forEach((button) => {
          expect(button).not.toBeDisabled();
        });
      });
    });
  });

  describe('backButton', () => {
    describe('when backButton is provided', () => {
      it('should render back button', async () => {
        const mockBackButton = createMockBackButton();

        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ backButton: mockBackButton })} />,
        );

        await waitForComponentToLoad();

        const backButton = screen.queryByRole('button', { name: /back/i });
        expect(backButton).toBeInTheDocument();
      });
    });

    describe('when backButton is not provided', () => {
      it('should not render back button', async () => {
        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();

        const backButton = screen.queryByRole('button', { name: /back/i });
        expect(backButton).not.toBeInTheDocument();
      });
    });

    describe('when backButton is clicked', () => {
      it('should call backButton.onClick', async () => {
        const user = userEvent.setup();
        const mockBackButton = createMockBackButton();

        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ backButton: mockBackButton })} />,
        );

        await waitForComponentToLoad();

        const backButton = screen.getByRole('button', { name: /back/i });
        await user.click(backButton);

        expect(mockBackButton.onClick).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('showSignRequest', () => {
    const signedSamlProvider = createMockIdentityProvider({
      options: {
        metadataUrl: 'https://idp.example.com/metadata',
        signSAMLRequest: true,
        signatureAlgorithm: 'rsa-sha256',
        digestAlgorithm: 'sha256',
      },
    } as Partial<IdpKnownResponse>);

    const openAdvancedSettings = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(
        await screen.findByRole('button', { name: /fields\.samlp\.advanced_settings\.title/i }),
      );
    };

    beforeEach(() => {
      const identityProviders =
        mockCoreClient.getMyOrganizationApiClient().organization.identityProviders;
      vi.mocked(identityProviders.get).mockResolvedValue(signedSamlProvider);
      vi.mocked(identityProviders.update).mockResolvedValue(signedSamlProvider);
    });

    describe('when not set', () => {
      it('should show the SAML sign request option', async () => {
        const user = userEvent.setup();
        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();
        await openAdvancedSettings(user);

        expect(
          screen.getByText('fields.samlp.advanced_settings.sign_request.label'),
        ).toBeInTheDocument();
      });
    });

    describe('when false', () => {
      it('should hide the SAML sign request option and keep request binding', async () => {
        const user = userEvent.setup();
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ showSignRequest: false })} />,
        );

        await waitForComponentToLoad();
        await openAdvancedSettings(user);

        expect(
          screen.queryByText('fields.samlp.advanced_settings.sign_request.label'),
        ).not.toBeInTheDocument();
        expect(
          screen.getByText('fields.samlp.advanced_settings.request_protocol_binding.label'),
        ).toBeInTheDocument();
      });

      it('should keep signSAMLRequest enabled when saving', async () => {
        const user = userEvent.setup();
        const props = createMockSsoProviderEditProps({ showSignRequest: false });
        renderWithProviders(<SsoProviderEdit {...props} />);

        await waitForComponentToLoad();
        const displayName = await screen.findByRole('textbox', {
          name: /fields\.display_name\.label/i,
        });
        await user.clear(displayName);
        await user.type(displayName, 'Renamed Provider');
        await user.click(screen.getByRole('button', { name: /submit_button_label/i }));

        await waitFor(() => {
          expect(
            mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.update,
          ).toHaveBeenCalledWith(
            props.providerId,
            expect.objectContaining({
              options: expect.objectContaining({
                signSAMLRequest: true,
                signatureAlgorithm: 'rsa-sha256',
                digestAlgorithm: 'sha256',
              }),
            }),
          );
        });
      });
    });
  });

  describe('tabs', () => {
    describe('SSO tab', () => {
      it('should display SSO configuration tab', async () => {
        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();

        expect(screen.getByText(/tabs.sso.name/i)).toBeInTheDocument();
      });
    });

    describe('Provisioning tab', () => {
      describe('when provisioning is enabled for strategy', () => {
        it('should display provisioning tab', async () => {
          renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

          await waitForComponentToLoad();

          // Note: Default mock provider should have provisioning enabled
          // Verify that the provisioning tab is present
          const provisioningTab = screen.queryByText(/tabs.provisioning.name/i);
          // Tab visibility depends on idpConfig and strategy
          expect(provisioningTab).toBeInTheDocument();
        });
      });

      describe('when the strategy uses Google Workspace directory provisioning', () => {
        it('should render the Google Workspace provisioning panel instead of the SCIM tab', async () => {
          const user = userEvent.setup();
          const apiService = mockCoreClient.getMyOrganizationApiClient().organization;
          apiService.configuration.identityProviders.get = vi.fn().mockResolvedValue({
            strategies: {
              googleapps: {
                enabled_features: ['provisioning'],
                provisioning_methods: ['google_workspace'],
                provisioning: { google_workspace: { sync_users: true } },
              },
            },
          });
          apiService.identityProviders.get = vi
            .fn()
            .mockResolvedValue(
              createMockIdentityProvider({ strategy: 'google-apps', is_enabled: true }),
            );
          const scimGet = vi.fn().mockResolvedValue(null);
          const directoryProvisioningGet = vi.fn().mockRejectedValue({ statusCode: 404 });
          Object.assign(apiService.identityProviders, {
            provisioning: { ...apiService.identityProviders.provisioning, get: scimGet },
            directoryProvisioning: { get: directoryProvisioningGet },
          });

          renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
          await waitForComponentToLoad();

          await user.click(await screen.findByText(/tabs.provisioning.name/i));

          expect(
            await screen.findByText('google_workspace.header.description_disabled'),
          ).toBeInTheDocument();
          expect(directoryProvisioningGet).toHaveBeenCalled();
          expect(scimGet).not.toHaveBeenCalled();
        });
      });

      describe('when provisioning is not enabled for strategy', () => {
        it('should not display provisioning tab when conditions are not met', async () => {
          const providerWithoutProvisioning = createMockIdentityProviderWithoutProvisioning();
          const apiService = mockCoreClient.getMyOrganizationApiClient().organization;
          apiService.identityProviders.get = vi.fn().mockResolvedValue(providerWithoutProvisioning);

          renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

          await waitForComponentToLoad();

          // Tab visibility logic depends on idpConfig and strategy
          // The component should still render the SSO and Domain tabs
          expect(screen.getByText(/tabs.sso.name/i)).toBeInTheDocument();
          expect(screen.getByText(/tabs.domains.name/i)).toBeInTheDocument();

          // Provisioning tab should NOT be present when provisioning is not enabled
          expect(screen.queryByText(/tabs.provisioning.name/i)).not.toBeInTheDocument();
        });
      });
    });

    describe('Domain tab', () => {
      it('should display domain configuration tab', async () => {
        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();

        expect(screen.getByText(/tabs.domains.name/i)).toBeInTheDocument();
      });
    });
  });

  describe('hideProvisioningTab', () => {
    describe('when is true', () => {
      it('should not display provisioning tab', async () => {
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ hideProvisioningTab: true })} />,
        );

        await waitForComponentToLoad();

        expect(screen.queryByText(/tabs.provisioning.name/i)).not.toBeInTheDocument();
      });
    });

    describe('when is false', () => {
      it('should display provisioning tab when enabled for strategy', async () => {
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ hideProvisioningTab: false })} />,
        );

        await waitForComponentToLoad();

        expect(screen.queryByText(/tabs.provisioning.name/i)).toBeInTheDocument();
      });
    });
  });

  describe('domains tab', () => {
    const verified = (id: string, domain: string, extra = {}) => ({
      id,
      org_id: 'org_1',
      domain,
      status: 'verified' as const,
      verification_txt: 'txt',
      verification_host: 'host',
      ...extra,
    });
    const orgDomains = [
      verified('d_assigned', 'assigned.com', { identity_provider_association: 'associated' }),
      verified('d_free1', 'free1.com', { identity_provider_association: 'unassociated' }),
      verified('d_free2', 'free2.com', { identity_provider_association: 'unassociated' }),
      verified('d_taken', 'taken.com', { identity_provider_association: 'associated' }),
      { ...verified('d_pending', 'pending.com'), status: 'pending' as const },
    ];
    const providerWithDomain = createMockIdentityProvider({
      domains: ['assigned.com'],
    } as Partial<IdpKnownResponse>);

    const editProps = createMockSsoProviderEditProps();

    const openDomainsTab = async (user: ReturnType<typeof userEvent.setup>) => {
      renderWithProviders(<SsoProviderEdit {...editProps} />);
      await waitForComponentToLoad();
      await user.click(await screen.findByRole('tab', { name: /tabs.domains.name/i }));
    };

    const openAssignModal = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(await screen.findByRole('button', { name: 'create_button_text' }));
      await user.click(await screen.findByLabelText('field.label'));
    };

    beforeEach(() => {
      const organizationApi = mockCoreClient.getMyOrganizationApiClient().organization;
      vi.mocked(organizationApi.identityProviders.get).mockResolvedValue(providerWithDomain);
      Object.assign(organizationApi.domains, {
        list: vi.fn().mockResolvedValue({ response: { organization_domains: orgDomains } }),
      });
      (organizationApi.identityProviders.domains.create as ReturnType<typeof vi.fn>)
        .mockReset()
        .mockResolvedValue({});
    });

    it('should list only the domains assigned to this provider, without toggles', async () => {
      const user = userEvent.setup();
      await openDomainsTab(user);

      expect(await screen.findByText('assigned.com')).toBeInTheDocument();
      expect(screen.queryByText('free1.com')).not.toBeInTheDocument();
      expect(screen.queryByText('taken.com')).not.toBeInTheDocument();
      expect(screen.queryByText('pending.com')).not.toBeInTheDocument();
      expect(within(screen.getByRole('tabpanel')).queryByRole('switch')).not.toBeInTheDocument();
    });

    describe('use for discovery column', () => {
      const withPolicy = (policy?: { default_value: boolean; allowed_values: boolean[] }) => {
        const organizationApi = mockCoreClient.getMyOrganizationApiClient().organization;
        vi.mocked(organizationApi.configuration.get).mockResolvedValue({
          allowed_strategies: ['okta'],
          connection_deletion_behavior: 'allow',
          ...(policy ? { use_for_organization_discovery: policy } : {}),
        });
        Object.assign(organizationApi.domains, {
          list: vi.fn().mockResolvedValue({
            response: {
              organization_domains: [{ ...orgDomains[0], use_for_organization_discovery: true }],
            },
          }),
        });
      };

      it('should show the discovery value of each assigned domain when the organization has a policy', async () => {
        const user = userEvent.setup();
        withPolicy({ default_value: false, allowed_values: [true, false] });
        await openDomainsTab(user);

        expect(await screen.findByText('table.columns.use_for_discovery')).toBeInTheDocument();
        const row = screen.getByRole('row', { name: /assigned\.com/i });
        expect(within(row).getByText('table.discovery_values.yes')).toBeInTheDocument();
        expect(within(screen.getByRole('tabpanel')).queryByRole('switch')).not.toBeInTheDocument();
      });

      it('should not show the column without a policy', async () => {
        const user = userEvent.setup();
        withPolicy();
        await openDomainsTab(user);

        await screen.findByText('assigned.com');
        expect(screen.queryByText('table.columns.use_for_discovery')).not.toBeInTheDocument();
      });
    });

    describe('domain_aliases_config', () => {
      const withMode = (
        mode: 'none' | 'optional' | 'required',
        provider: Partial<IdpKnownResponse>,
      ) => {
        const organizationApi = mockCoreClient.getMyOrganizationApiClient().organization;
        vi.mocked(organizationApi.configuration.identityProviders.get).mockResolvedValue(
          createMockIdpConfiguration({ domain_aliases_config: { domain_verification: mode } }),
        );
        vi.mocked(organizationApi.identityProviders.get).mockResolvedValue(
          createMockIdentityProvider(provider),
        );
      };
      const removeButtons = () =>
        screen.findAllByRole('button', { name: 'table.actions.remove_domain_aria_label' });
      const removeButton = async () => (await removeButtons())[0]!;

      it('should keep the only domain of an enabled provider in required mode', async () => {
        const user = userEvent.setup();
        withMode('required', { is_enabled: true, domains: ['assigned.com'] });
        await openDomainsTab(user);

        expect(await removeButton()).toHaveAttribute('aria-disabled', 'true');
        expect(within(screen.getByRole('tabpanel')).getByRole('alert')).toHaveTextContent(
          'table.actions.last_verified_domain_tooltip',
        );
        expect(screen.getByRole('button', { name: 'create_button_text' })).toBeEnabled();
      });

      it('should let an enabled provider with two domains drop one in required mode', async () => {
        const user = userEvent.setup();
        withMode('required', { is_enabled: true, domains: ['assigned.com', 'taken.com'] });
        await openDomainsTab(user);

        expect(await removeButtons()).toHaveLength(2);
        expect(within(screen.getByRole('tabpanel')).queryByRole('alert')).not.toBeInTheDocument();
        (await removeButtons()).forEach((button) => expect(button).toBeEnabled());
      });

      it('should count only the verified domains it lists when locking the last one', async () => {
        const user = userEvent.setup();
        withMode('required', { is_enabled: true, domains: ['assigned.com', 'pending.com'] });
        await openDomainsTab(user);

        expect(await removeButtons()).toHaveLength(1);
        expect(await removeButton()).toHaveAttribute('aria-disabled', 'true');
      });

      it('should let a disabled provider drop its only domain in required mode', async () => {
        const user = userEvent.setup();
        withMode('required', { is_enabled: false, domains: ['assigned.com'] });
        await openDomainsTab(user);

        expect(await removeButton()).toBeEnabled();
      });

      it('should disable Assign but keep Remove in none mode', async () => {
        const user = userEvent.setup();
        withMode('none', { is_enabled: true, domains: ['assigned.com'] });
        await openDomainsTab(user);

        expect(await removeButton()).toBeEnabled();
        expect(screen.getByRole('button', { name: 'create_button_text' })).toBeDisabled();
      });
    });

    it('should remove a domain from the provider with the existing dissociate call', async () => {
      const user = userEvent.setup();
      await openDomainsTab(user);

      await user.click(
        await screen.findByRole('button', { name: 'table.actions.remove_domain_aria_label' }),
      );

      await waitFor(() => {
        expect(
          mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.domains.delete,
        ).toHaveBeenCalledWith(providerWithDomain.id, 'assigned.com');
      });
    });

    it('should offer only verified, unassigned domains and assign the selection', async () => {
      const user = userEvent.setup();
      await openDomainsTab(user);
      await openAssignModal(user);

      expect(await screen.findByRole('button', { name: 'free1.com' })).toBeInTheDocument();
      expect(
        mockCoreClient.getMyOrganizationApiClient().organization.domains.list,
      ).toHaveBeenCalledWith({ take: 100 });
      expect(screen.getByRole('button', { name: 'free2.com' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'taken.com' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'pending.com' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'assigned.com' })).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'free1.com' }));
      await user.click(screen.getByRole('button', { name: 'free2.com' }));
      await user.click(screen.getByRole('button', { name: 'actions.assign_button_text' }));

      const create =
        mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.domains.create;
      await waitFor(() => {
        expect(create).toHaveBeenCalledTimes(2);
      });
      expect(create).toHaveBeenNthCalledWith(1, editProps.providerId, { domain: 'free1.com' });
      expect(create).toHaveBeenNthCalledWith(2, editProps.providerId, { domain: 'free2.com' });
    });

    it('should keep the modal open when a domain is rejected as already associated', async () => {
      const user = userEvent.setup();
      const create = mockCoreClient.getMyOrganizationApiClient().organization.identityProviders
        .domains.create as ReturnType<typeof vi.fn>;
      create.mockResolvedValueOnce({}).mockRejectedValueOnce(
        Object.assign(new Error('Domain Already Associated'), {
          statusCode: 409,
          body: { type: 'https://auth0.com/api-errors#A0E-409-0004', status: 409 },
        }),
      );
      await openDomainsTab(user);
      await openAssignModal(user);

      await user.click(await screen.findByRole('button', { name: 'free1.com' }));
      await user.click(screen.getByRole('button', { name: 'free2.com' }));
      await user.click(screen.getByRole('button', { name: 'actions.assign_button_text' }));

      await waitFor(() => {
        expect(create).toHaveBeenCalledTimes(2);
      });
      expect(
        await screen.findByRole('button', { name: 'actions.assign_button_text' }),
      ).toBeInTheDocument();
    });
  });

  describe('hideDomainsTab', () => {
    describe('when not set', () => {
      it('should display the domains tab', async () => {
        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();

        expect(screen.getByRole('tab', { name: /tabs.domains.name/i })).toBeInTheDocument();
      });
    });

    describe('when is true', () => {
      it('should not display the domains tab', async () => {
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ hideDomainsTab: true })} />,
        );

        await waitForComponentToLoad();

        expect(screen.queryByRole('tab', { name: /tabs.domains.name/i })).not.toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /tabs.sso.name/i })).toBeInTheDocument();
        expect(screen.getByRole('tablist')).toHaveClass('grid-cols-2');
      });

      it('should leave only the SSO tab when provisioning is hidden too', async () => {
        renderWithProviders(
          <SsoProviderEdit
            {...createMockSsoProviderEditProps({ hideDomainsTab: true, hideProvisioningTab: true })}
          />,
        );

        await waitForComponentToLoad();

        expect(screen.getAllByRole('tab')).toHaveLength(1);
        expect(screen.getByRole('tablist')).toHaveClass('grid-cols-1');
      });
    });
  });

  describe('hideDeleteProvider', () => {
    describe('when is true', () => {
      it('should not display delete provider button', async () => {
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ hideDeleteProvider: true })} />,
        );

        await waitForComponentToLoad();

        const deleteButtons = screen.queryAllByRole('button', {
          name: /delete_button_label/i,
        });
        expect(deleteButtons.length).toBe(0);
      });
    });

    describe('when is false', () => {
      it('should display delete provider button', async () => {
        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ hideDeleteProvider: false })} />,
        );

        await waitForComponentToLoad();

        const deleteButtons = screen.queryAllByRole('button', {
          name: /delete_button_label/i,
        });
        expect(deleteButtons.length).toBeGreaterThan(0);
      });
    });
  });

  describe('hideRemoveFromOrganization', () => {
    describe('when is true', () => {
      it('should not display remove from organization button', async () => {
        renderWithProviders(
          <SsoProviderEdit
            {...createMockSsoProviderEditProps({ hideRemoveFromOrganization: true })}
          />,
        );

        await waitForComponentToLoad();

        const removeButtons = screen.queryAllByRole('button', {
          name: /remove_button_label/i,
        });
        expect(removeButtons.length).toBe(0);
      });
    });

    describe('when is false', () => {
      it('should display remove from organization button', async () => {
        renderWithProviders(
          <SsoProviderEdit
            {...createMockSsoProviderEditProps({ hideRemoveFromOrganization: false })}
          />,
        );

        await waitForComponentToLoad();

        const removeButtons = screen.queryAllByRole('button', {
          name: /remove_button_label/i,
        });
        expect(removeButtons.length).toBeGreaterThan(0);
      });
    });
  });

  describe('hideAttributeMappings', () => {
    describe('on SSO tab', () => {
      describe('when is true', () => {
        it('should not display attribute mappings section', async () => {
          renderWithProviders(
            <SsoProviderEdit
              {...createMockSsoProviderEditProps({ hideAttributeMappings: true })}
            />,
          );

          await waitForComponentToLoad();

          expect(screen.queryByText(/mappings.title/i)).not.toBeInTheDocument();
        });
      });

      describe('when is false', () => {
        it('should display attribute mappings section', async () => {
          renderWithProviders(
            <SsoProviderEdit
              {...createMockSsoProviderEditProps({ hideAttributeMappings: false })}
            />,
          );

          await waitForComponentToLoad();

          expect(screen.queryByText(/mappings.title/i)).toBeInTheDocument();
        });
      });
    });

    describe('on Provisioning tab', () => {
      describe('when is true', () => {
        it('should not display attribute mappings section', async () => {
          const user = userEvent.setup();

          renderWithProviders(
            <SsoProviderEdit
              {...createMockSsoProviderEditProps({ hideAttributeMappings: true })}
            />,
          );

          await waitForComponentToLoad();

          const provisioningTab = screen.getByText(/tabs.provisioning.name/i);
          await user.click(provisioningTab);

          await waitFor(() => {
            expect(screen.queryByText(/mappings.title/i)).not.toBeInTheDocument();
          });
        });
      });
    });
  });

  describe('sso action props', () => {
    describe('when enableProviderAction is provided', () => {
      it('should call onBefore when toggling provider', async () => {
        const user = userEvent.setup();
        const enableProviderAction = createMockEnableProviderAction();

        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ enableProviderAction })} />,
        );

        await waitForComponentToLoad();

        // Toggle the provider switch
        const switches = screen.getAllByRole('switch');
        expect(switches.length).toBeGreaterThan(0);

        const providerSwitch = switches[0];
        expect(providerSwitch).toBeDefined();

        await user.click(providerSwitch!);

        await waitFor(() => {
          expect(enableProviderAction.onBefore).toHaveBeenCalled();
        });
      });

      it('should call onAfter after successful update', async () => {
        const user = userEvent.setup();
        const enableProviderAction = createMockEnableProviderAction();

        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ enableProviderAction })} />,
        );

        await waitForComponentToLoad();

        // Toggle the provider switch
        const switches = screen.getAllByRole('switch');
        const providerSwitch = switches[0];
        expect(providerSwitch).toBeDefined();

        await user.click(providerSwitch!);

        await waitFor(() => {
          expect(enableProviderAction.onAfter).toHaveBeenCalled();
        });
      });

      it('should not update when onBefore returns false', async () => {
        const user = userEvent.setup();
        const enableProviderAction = createMockEnableProviderAction();
        enableProviderAction.onBefore = vi.fn(() => false);

        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ enableProviderAction })} />,
        );

        await waitForComponentToLoad();

        // Toggle the provider switch
        const switches = screen.getAllByRole('switch');
        const providerSwitch = switches[0];
        expect(providerSwitch).toBeDefined();

        await user.click(providerSwitch!);

        await waitFor(() => {
          expect(enableProviderAction.onBefore).toHaveBeenCalled();
        });

        // Verify that the update API was not called
        expect(enableProviderAction.onAfter).not.toHaveBeenCalled();
      });

      it('should disable switch when enableProviderAction.disabled is true', async () => {
        const enableProviderAction = createMockEnableProviderAction();
        enableProviderAction.disabled = true;

        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ enableProviderAction })} />,
        );

        await waitForComponentToLoad();

        const switches = screen.getAllByRole('switch');
        const providerSwitch = switches[0];
        expect(providerSwitch).toBeDisabled();
      });
    });

    describe('when sso.deleteAction is provided', () => {
      it('should render with deleteAction props', async () => {
        const ssoActions = createMockSsoActions();

        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ sso: ssoActions })} />,
        );

        await waitForComponentToLoad();

        // Component renders with delete action props
        expect(screen.getByText(/tabs.sso.name/i)).toBeInTheDocument();

        // Delete button should be available
        const deleteButtons = screen.queryAllByRole('button', {
          name: /delete_button_label/i,
        });
        expect(deleteButtons.length).toBeGreaterThan(0);
      });
    });

    describe('when sso.deleteFromOrganizationAction is provided', () => {
      it('should render with deleteFromOrg action props', async () => {
        const ssoActions = createMockSsoActions();

        renderWithProviders(
          <SsoProviderEdit {...createMockSsoProviderEditProps({ sso: ssoActions })} />,
        );

        await waitForComponentToLoad();

        // Component renders with deleteFromOrg action props
        expect(screen.getByText(/tabs.sso.name/i)).toBeInTheDocument();

        // Remove button should be available
        const removeButtons = screen.queryAllByRole('button', {
          name: /remove_button_label/i,
        });
        expect(removeButtons.length).toBeGreaterThan(0);
      });
    });
  });

  describe('provisioning guided setup', () => {
    const turnProvisioningOn = () => {
      const { provisioning } = mockCoreClient.getMyOrganizationApiClient().organization
        .identityProviders as unknown as { provisioning: { get: ReturnType<typeof vi.fn> } };
      provisioning.get = vi.fn().mockResolvedValue({
        strategy: 'samlp',
        user_id_attribute: 'externalId',
        attributes: [],
      });
    };

    const openGuidedSetup = async (user: ReturnType<typeof userEvent.setup>) => {
      await waitForComponentToLoad();
      await user.click(screen.getByText(/tabs.provisioning.name/i));
      await user.click(await screen.findByRole('button', { name: /guided_setup_button_label/ }));
      await waitFor(() =>
        expect(
          document.querySelector('[data-slot="sso-guided-setup-page-title"]'),
        ).toHaveTextContent('Configure Provisioning'),
      );
    };

    it('is offered by default', async () => {
      turnProvisioningOn();
      const user = userEvent.setup();
      renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
      await waitForComponentToLoad();

      await user.click(screen.getByText(/tabs.provisioning.name/i));

      expect(
        await screen.findByRole('button', { name: /guided_setup_button_label/ }),
      ).toBeVisible();
    });

    it('is not offered when disabled', async () => {
      turnProvisioningOn();
      const user = userEvent.setup();
      renderWithProviders(
        <SsoProviderEdit {...createMockSsoProviderEditProps({ hideGuidedSetup: true })} />,
      );
      await waitForComponentToLoad();

      await user.click(screen.getByText(/tabs.provisioning.name/i));

      await waitFor(() =>
        expect(screen.getByRole('switch', { checked: true })).toBeInTheDocument(),
      );
      expect(
        screen.queryByRole('button', { name: /guided_setup_button_label/ }),
      ).not.toBeInTheDocument();
    });

    it('replaces the tabs with the provisioning instructions', async () => {
      turnProvisioningOn();
      const user = userEvent.setup();
      renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

      await openGuidedSetup(user);

      expect(screen.getByRole('heading', { name: 'provisioning_setup.title' })).toHaveFocus();
      expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
      expect(
        screen.getByDisplayValue(/\/scim\/v2\/connections\/con_abc123xyz456\/$/),
      ).toBeInTheDocument();
    });

    describe('when provisioning is off and the host has a createAction', () => {
      const provisioningApi = () =>
        mockCoreClient.getMyOrganizationApiClient().organization.identityProviders
          .provisioning as unknown as {
          create: ReturnType<typeof vi.fn>;
          get: ReturnType<typeof vi.fn>;
        };

      const renderWithCreateAction = (
        createAction: {
          onBefore: ReturnType<typeof vi.fn>;
          onAfter?: ReturnType<typeof vi.fn>;
        },
        guidedActions: Record<string, { onAfter: ReturnType<typeof vi.fn> }> = {},
      ) => {
        mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.get = vi
          .fn()
          .mockResolvedValue(createMockIdentityProvider({ is_enabled: true }));
        return renderWithProviders(
          <SsoProviderEdit
            {...createMockSsoProviderEditProps({
              provisioning: { createAction, ...guidedActions },
            })}
          />,
        );
      };

      const openWithoutConfig = async () => {
        const config = { strategy: 'samlp', user_id_attribute: 'externalId', attributes: [] };
        let isCreated = false;
        provisioningApi().get = vi.fn(() =>
          isCreated ? Promise.resolve(config) : Promise.reject({ status: 404 }),
        );
        provisioningApi().create = vi.fn(async () => ((isCreated = true), config));
        const scimTokens = {
          list: vi.fn(async () => ({ scim_tokens: [] })),
          create: vi.fn(async () => ({ token_id: 'tok_1', token: 'secret' })),
        };
        Object.assign(provisioningApi(), { scimTokens });
        const hooks = {
          createAction: { onBefore: vi.fn(() => true), onAfter: vi.fn() },
          createGuidedSetupAction: { onAfter: vi.fn() },
          completeGuidedSetupAction: { onAfter: vi.fn() },
        };
        mockToast().mockedShowToast.mockClear();
        const user = userEvent.setup();
        const { createAction, ...guidedActions } = hooks;
        renderWithCreateAction(createAction, guidedActions);
        await openGuidedSetup(user);
        return { ...hooks, scimTokens, user };
      };
      const completedWithConfig = () =>
        expect.arrayContaining([expect.objectContaining({ strategy: 'samlp' })]);

      it('creates nothing on open, and Cancel keeps provisioning off', async () => {
        const { user, createGuidedSetupAction, scimTokens } = await openWithoutConfig();

        expect(mockToast().mockedShowToast).not.toHaveBeenCalled();
        expect(scimTokens.list).not.toHaveBeenCalled();
        await user.click(screen.getByRole('button', { name: /^cancel$/ }));

        expect(await screen.findByRole('tablist')).toBeInTheDocument();
        expect(provisioningApi().create).not.toHaveBeenCalled();
        expect(createGuidedSetupAction.onAfter).not.toHaveBeenCalled();
      });

      it('creates the configuration at the final button and runs both guided hooks', async () => {
        const { user, createAction, createGuidedSetupAction, completeGuidedSetupAction } =
          await openWithoutConfig();

        await user.click(screen.getByRole('button', { name: /^create_provisioning$/ }));

        await waitFor(() =>
          expect(completeGuidedSetupAction.onAfter.mock.calls[0]).toEqual(completedWithConfig()),
        );
        expect(createGuidedSetupAction.onAfter).toHaveBeenCalledTimes(1);
        expect(createAction.onAfter).not.toHaveBeenCalled();
        expect(await screen.findByRole('tablist')).toBeInTheDocument();
      });

      it('disables Back while the final button creates and then loads the configuration', async () => {
        const { user, completeGuidedSetupAction } = await openWithoutConfig();
        const hold = (api: ReturnType<typeof vi.fn>) => {
          const run = api.getMockImplementation()!;
          let release!: () => void;
          api.mockImplementationOnce(
            (...args) => new Promise((resolve) => (release = () => resolve(run(...args)))),
          );
          return () => release();
        };
        const finishCreate = hold(provisioningApi().create as ReturnType<typeof vi.fn>);
        const get = provisioningApi().get as ReturnType<typeof vi.fn>;
        const finishFetch = hold(get);
        const getCalls = get.mock.calls.length;
        const back = screen.getByRole('button', { name: /provisioning_setup\.back_button_text/ });

        await user.click(screen.getByRole('button', { name: /^create_provisioning$/ }));
        await waitFor(() => expect(back).toBeDisabled());
        finishCreate();
        await waitFor(() => expect(get).toHaveBeenCalledTimes(getCalls + 1));
        expect(back).toBeDisabled();
        finishFetch();

        await waitFor(() => expect(completeGuidedSetupAction.onAfter).toHaveBeenCalledTimes(1));
      });

      it('creates the configuration, then the token, at Generate Token', async () => {
        const { user, scimTokens, createGuidedSetupAction, completeGuidedSetupAction } =
          await openWithoutConfig();

        await user.click(screen.getByRole('button', { name: /generate_button_label/ }));
        await user.click(await screen.findByRole('button', { name: /next_button_label/ }));
        await waitFor(() => expect(scimTokens.create).toHaveBeenCalledTimes(1));
        await user.click(screen.getByRole('button', { name: /copy_and_close_button_label/ }));
        await user.click(await screen.findByRole('button', { name: /^done$/ }));

        expect(createGuidedSetupAction.onAfter).toHaveBeenCalledTimes(1);
        expect(completeGuidedSetupAction.onAfter.mock.calls[0]).toEqual(completedWithConfig());
        expect(provisioningApi().create).toHaveBeenCalledTimes(1);
      });

      it('does not turn provisioning on from the switch when onBefore returns false', async () => {
        const createAction = { onBefore: vi.fn(() => false), onAfter: vi.fn() };
        const user = userEvent.setup();
        renderWithCreateAction(createAction);
        await waitForComponentToLoad();
        await user.click(screen.getByText(/tabs.provisioning.name/i));

        await user.click(await within(screen.getByRole('tabpanel')).findByRole('switch'));

        await waitFor(() => expect(createAction.onBefore).toHaveBeenCalledTimes(1));
        expect(provisioningApi().create).not.toHaveBeenCalled();
        expect(createAction.onAfter).not.toHaveBeenCalled();
      });

      it('runs createAction.onAfter, not the guided one, when the switch turns provisioning on', async () => {
        const createAction = { onBefore: vi.fn(() => true), onAfter: vi.fn() };
        const createGuidedSetupAction = { onAfter: vi.fn() };
        provisioningApi().create = vi.fn(async () => ({ strategy: 'samlp', attributes: [] }));
        const user = userEvent.setup();
        renderWithCreateAction(createAction, { createGuidedSetupAction });
        await waitForComponentToLoad();
        await user.click(screen.getByText(/tabs.provisioning.name/i));

        await user.click(await within(screen.getByRole('tabpanel')).findByRole('switch'));

        await waitFor(() => expect(createAction.onAfter).toHaveBeenCalledTimes(1));
        expect(createGuidedSetupAction.onAfter).not.toHaveBeenCalled();
      });

      it('runs completeGuidedSetupAction.onAfter on Done', async () => {
        const createAction = { onBefore: vi.fn(() => true) };
        const completeGuidedSetupAction = { onAfter: vi.fn() };
        const config = { strategy: 'samlp', user_id_attribute: 'externalId', attributes: [] };
        provisioningApi().get = vi.fn().mockResolvedValue(config);
        const user = userEvent.setup();
        renderWithCreateAction(createAction, { completeGuidedSetupAction });
        await openGuidedSetup(user);

        await user.click(screen.getByRole('button', { name: /^done$/ }));

        expect(completeGuidedSetupAction.onAfter).toHaveBeenCalledTimes(1);
        expect(completeGuidedSetupAction.onAfter).toHaveBeenCalledWith(
          expect.objectContaining({ is_enabled: true }),
          expect.objectContaining({ strategy: 'samlp' }),
        );
      });
    });

    it('returns to the Provisioning tab on Done', async () => {
      turnProvisioningOn();
      const user = userEvent.setup();
      renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
      await openGuidedSetup(user);

      await user.click(screen.getByRole('button', { name: /^done$/ }));

      expect(screen.getByRole('tab', { name: /tabs.provisioning.name/i })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await waitFor(() =>
        expect(screen.getByRole('button', { name: /guided_setup_button_label/ })).toHaveFocus(),
      );
    });

    it('leaves focus on the tab when the Provisioning tab is revisited after Done', async () => {
      turnProvisioningOn();
      const user = userEvent.setup();
      renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
      await openGuidedSetup(user);
      await user.click(screen.getByRole('button', { name: /^done$/ }));
      await waitFor(() =>
        expect(screen.getByRole('button', { name: /guided_setup_button_label/ })).toHaveFocus(),
      );

      await user.click(screen.getByRole('tab', { name: /tabs.sso.name/i }));
      await user.click(screen.getByRole('tab', { name: /tabs.provisioning.name/i }));

      await screen.findByRole('button', { name: /guided_setup_button_label/ });
      expect(screen.getByRole('tab', { name: /tabs.provisioning.name/i })).toHaveFocus();
    });

    it('returns to the Provisioning tab with the back button', async () => {
      turnProvisioningOn();
      const user = userEvent.setup();
      renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
      await openGuidedSetup(user);

      await user.click(screen.getByRole('button', { name: /provisioning_setup.back_button_text/ }));

      expect(screen.getByRole('tab', { name: /tabs.provisioning.name/i })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(document.querySelector('[data-slot="sso-guided-setup-page-title"]')).toBeNull();
      await waitFor(() =>
        expect(screen.getByRole('button', { name: /guided_setup_button_label/ })).toHaveFocus(),
      );
    });
  });

  describe('provisioning action props', () => {
    describe('when provisioning.createAction is provided', () => {
      it('should render with custom create provisioning action', async () => {
        const createAction = {
          disabled: false,
          onBefore: vi.fn(() => true),
          onAfter: vi.fn(),
        };

        renderWithProviders(
          <SsoProviderEdit
            {...createMockSsoProviderEditProps({ provisioning: { createAction } })}
          />,
        );

        await waitForComponentToLoad();

        // Component renders successfully with provisioning createAction
        expect(screen.getByText(/tabs.sso.name/i)).toBeInTheDocument();

        // Provisioning tab may be visible depending on strategy
        const provisioningTab = screen.queryByText(/tabs.provisioning.name/i);
        expect(provisioningTab).toBeInTheDocument();
      });
    });

    describe('when provisioning.deleteAction is provided', () => {
      it('should render with custom delete provisioning action', async () => {
        const deleteAction = {
          disabled: false,
          onBefore: vi.fn(() => true),
          onAfter: vi.fn(),
        };

        renderWithProviders(
          <SsoProviderEdit
            {...createMockSsoProviderEditProps({ provisioning: { deleteAction } })}
          />,
        );

        await waitForComponentToLoad();

        // Component renders successfully with provisioning deleteAction
        expect(screen.getByText(/tabs.sso.name/i)).toBeInTheDocument();
      });
    });

    describe('when provisioning.createScimTokenAction is provided', () => {
      it('should render with custom SCIM token creation action', async () => {
        const createScimTokenAction = {
          disabled: false,
          onBefore: vi.fn(() => true),
          onAfter: vi.fn(),
        };

        renderWithProviders(
          <SsoProviderEdit
            {...createMockSsoProviderEditProps({
              provisioning: { createScimTokenAction },
            })}
          />,
        );

        await waitForComponentToLoad();

        // Component renders successfully with SCIM token action
        expect(screen.getByText(/tabs.sso.name/i)).toBeInTheDocument();
      });
    });

    describe('when provisioning.deleteScimTokenAction is provided', () => {
      it('should render with custom SCIM token deletion action', async () => {
        const deleteScimTokenAction = {
          disabled: false,
          onBefore: vi.fn(() => true),
          onAfter: vi.fn(),
        };

        renderWithProviders(
          <SsoProviderEdit
            {...createMockSsoProviderEditProps({
              provisioning: { deleteScimTokenAction },
            })}
          />,
        );

        await waitForComponentToLoad();

        // Component renders successfully with SCIM token deletion action
        expect(screen.getByText(/tabs.sso.name/i)).toBeInTheDocument();
      });
    });
  });

  describe('domains action props', () => {
    describe('when domains.createAction is provided', () => {
      it('should render with custom domain create action', async () => {
        const domains = {
          createAction: {
            disabled: false,
            onBefore: vi.fn(() => true),
            onAfter: vi.fn(),
          },
          deleteAction: {
            disabled: false,
            onBefore: vi.fn(() => true),
            onAfter: vi.fn(),
          },
        };

        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps({ domains })} />);

        await waitForComponentToLoad();

        // Component renders with domain actions
        expect(screen.getByText(/tabs.sso.name/i)).toBeInTheDocument();
        expect(screen.getByText(/tabs.domains.name/i)).toBeInTheDocument();
      });
    });

    describe('when domains.deleteAction is provided', () => {
      it('should render with custom domain delete action', async () => {
        const domains = {
          createAction: {
            disabled: false,
            onBefore: vi.fn(() => true),
            onAfter: vi.fn(),
          },
          deleteAction: {
            disabled: false,
            onBefore: vi.fn(() => true),
            onAfter: vi.fn(),
          },
        };

        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps({ domains })} />);

        await waitForComponentToLoad();

        // Component renders with domain actions
        expect(screen.getByText(/tabs.domains.name/i)).toBeInTheDocument();
      });
    });
  });

  describe('tab switching', () => {
    describe('when user clicks on different tabs', () => {
      it('should switch between SSO and Domain tabs', async () => {
        const user = userEvent.setup();

        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();

        // Initially on SSO tab
        const ssoTab = screen.getByText(/tabs.sso.name/i);
        expect(ssoTab).toBeInTheDocument();

        // Click on Domain tab
        const domainTab = screen.getByText(/tabs.domains.name/i);
        await user.click(domainTab);

        // Domain tab content should be displayed
        await waitFor(() => {
          expect(domainTab).toBeInTheDocument();
        });
      });

      it('should switch to provisioning tab if available', async () => {
        const user = userEvent.setup();

        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();

        // Check if provisioning tab is available
        const provisioningTab = screen.queryByText(/tabs.provisioning.name/i);

        expect(provisioningTab).toBeInTheDocument();
        await user.click(provisioningTab!);

        // Provisioning tab content should be displayed
        await waitFor(() => {
          expect(provisioningTab).toBeInTheDocument();
        });
      });
    });
  });

  describe('provider toggle', () => {
    describe('when user toggles provider enabled state', () => {
      it('should update provider enabled status', async () => {
        const user = userEvent.setup();

        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();

        // Toggle switch is in header actions
        const switches = screen.getAllByRole('switch');
        expect(switches.length).toBeGreaterThan(0);

        const firstSwitch = switches[0];
        expect(firstSwitch).toBeDefined();

        await user.click(firstSwitch!);

        await waitFor(() => {
          expect(
            mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.update,
          ).toHaveBeenCalled();
        });
      });
    });
  });

  describe('header rendering', () => {
    describe('when provider is loaded', () => {
      it('should render provider display name in header', async () => {
        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();

        expect(screen.getByText(mockProvider.display_name!)).toBeInTheDocument();
      });

      it('should render all available tabs', async () => {
        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();

        expect(screen.getByText(/tabs.sso.name/i)).toBeInTheDocument();
        expect(screen.getByText(/tabs.domains.name/i)).toBeInTheDocument();
      });
    });
  });

  describe('error handling', () => {
    describe('when provider fails to load', () => {
      it('should handle error gracefully', async () => {
        const apiService = mockCoreClient.getMyOrganizationApiClient().organization;
        apiService.identityProviders.get = vi
          .fn()
          .mockRejectedValue(new Error('Provider not found'));

        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitFor(() => {
          expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
        });
      });
    });
  });

  describe('form interaction', () => {
    describe('when form inputs are modified', () => {
      it('should allow toggling provider switches', async () => {
        const user = userEvent.setup();

        renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);

        await waitForComponentToLoad();

        const switches = screen.getAllByRole('switch');
        expect(switches.length).toBeGreaterThan(0);

        const firstSwitch = switches[0];
        expect(firstSwitch).toBeDefined();
        expect(firstSwitch).not.toBeDisabled();

        await user.click(firstSwitch!);

        await waitFor(() => {
          expect(
            mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.update,
          ).toHaveBeenCalled();
        });
      });
    });
  });

  describe('domain verification', () => {
    const arrange = (
      domainVerification: 'none' | 'optional' | 'required',
      provider: Partial<IdpKnownResponse>,
    ) => {
      const organization = mockCoreClient.getMyOrganizationApiClient().organization;
      vi.mocked(organization.configuration.identityProviders.get).mockResolvedValue(
        createMockIdpConfiguration({
          strategies: {
            samlp: { enabled_features: ['provisioning'], provisioning_methods: ['scim'] },
          },
          domain_aliases_config: { domain_verification: domainVerification },
        }),
      );
      vi.mocked(organization.identityProviders.get).mockResolvedValue({
        ...mockProvider,
        ...provider,
      } as IdpKnownResponse);
    };

    it('blocks enabling the provider while it has no verified domain in required mode', async () => {
      arrange('required', { is_enabled: false, domains: [] });
      renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
      await waitForComponentToLoad();

      expect(screen.getAllByRole('switch')[0]).toBeDisabled();
    });

    it('names the enable switch and describes why it is blocked', async () => {
      arrange('required', { is_enabled: false, domains: [] });
      renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
      await waitForComponentToLoad();

      const toggle = screen.getAllByRole('switch')[0]!;
      expect(toggle).toHaveAccessibleName('header.enable_provider_tooltip_text');
      expect(toggle).toHaveAccessibleDescription(
        'header.enable_provider_blocked_domains_tooltip_text',
      );
    });

    it('lets the provider be enabled once it has a domain in required mode', async () => {
      arrange('required', { is_enabled: false, domains: ['example.com'] });
      renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
      await waitForComponentToLoad();

      expect(screen.getAllByRole('switch')[0]).toBeEnabled();
    });

    it('does not block enabling in optional mode', async () => {
      arrange('optional', { is_enabled: false, domains: [] });
      renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
      await waitForComponentToLoad();

      expect(screen.getAllByRole('switch')[0]).toBeEnabled();
    });
  });

  describe('provider access level', () => {
    const arrange = (access_level: 'readonly' | 'limited') => {
      const organization = mockCoreClient.getMyOrganizationApiClient().organization;
      vi.mocked(organization.identityProviders.get).mockResolvedValue({
        ...mockProvider,
        is_enabled: true,
        access_level,
      } as IdpKnownResponse);
    };

    it('disables the enable switch with read-only access', async () => {
      arrange('readonly');
      renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
      await waitForComponentToLoad();

      expect(screen.getAllByRole('switch')[0]).toBeDisabled();
    });

    it('keeps the enable switch available with limited access', async () => {
      arrange('limited');
      renderWithProviders(<SsoProviderEdit {...createMockSsoProviderEditProps()} />);
      await waitForComponentToLoad();

      expect(screen.getAllByRole('switch')[0]).toBeEnabled();
    });
  });
});
