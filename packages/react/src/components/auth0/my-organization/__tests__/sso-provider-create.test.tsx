import {
  AVAILABLE_STRATEGY_LIST,
  idpConfigQueryKeys,
  type ComponentAction,
  type Domain,
  type IdpKnownResponse,
  type CreateIdentityProviderRequestContentPrivate,
} from '@auth0/universal-components-core';
import type { QueryClient } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import {
  SsoProviderCreate,
  SsoProviderCreateView,
} from '@/components/auth0/my-organization/sso-provider-create';
import * as useConfigModule from '@/hooks/my-organization/shared/services/use-config-service';
import * as useIdpConfigModule from '@/hooks/my-organization/shared/services/use-idp-config-service';
import { useSsoProviderCreate } from '@/hooks/my-organization/use-sso-provider-create';
import * as useCoreClientModule from '@/hooks/shared/use-core-client';
import { createMockUseConfig } from '@/tests/utils/__mocks__/my-organization/config/config.mocks';
import { createMockDomain } from '@/tests/utils/__mocks__/my-organization/domain-management/domain.mocks';
import { createMockUseIdpConfig } from '@/tests/utils/__mocks__/my-organization/idp-management/idp-config.mocks';
import { createMockIdpInstructions } from '@/tests/utils/__mocks__/my-organization/idp-management/idp-instructions.mocks';
import { ALL_MY_ORG_PERMISSIONS } from '@/tests/utils/__mocks__/permissions/permission.mocks';
import { createTestQueryClient, renderWithProviders } from '@/tests/utils/test-provider';
import { mockCore, mockToast } from '@/tests/utils/test-setup';
import type { SsoProviderCreateProps } from '@/types/my-organization/idp-management/sso-provider/sso-provider-create-types';

mockToast();
const { initMockCoreClient } = mockCore();

const createMockSsoProviderCreateProps = (
  overrides?: Partial<SsoProviderCreateProps>,
): SsoProviderCreateProps => ({
  createAction: {
    disabled: false,
    onBefore: vi.fn(() => true),
    onAfter: vi.fn(),
  },
  customMessages: {},
  styling: {
    variables: { common: {}, light: {}, dark: {} },
    classes: {},
  },
  backButton: undefined,
  onNext: undefined,
  onPrevious: undefined,
  schema: undefined,
  ...overrides,
});

const createMockCreateAction = (): ComponentAction<
  CreateIdentityProviderRequestContentPrivate,
  IdpKnownResponse
> => ({
  disabled: false,
  onBefore: vi.fn(() => true),
  onAfter: vi.fn(),
});

const createMockBackButton = () => ({
  onClick: vi.fn(),
});

const waitForComponentToLoad = async () => {
  await screen.findByTestId('sso-provider-create-content');

  return await waitFor(() => {
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
};

const waitForStrategyButtons = async () => {
  const wizardContent = await screen.findByTestId('sso-provider-create-content');

  await waitFor(() => {
    const strategyButtons = wizardContent.querySelectorAll('button[class*="justify-start"]');
    expect(strategyButtons.length).toBeGreaterThan(0);
  });

  return wizardContent.querySelectorAll('button[class*="justify-start"]');
};

const createMockIdpConfig = () => ({
  organization: {
    can_set_show_as_button: true,
    can_set_assign_membership_on_login: true,
  },
  strategies: AVAILABLE_STRATEGY_LIST,
});

/** The default configuration with a required email mapping for every strategy. */
const createIdpConfigWithMappings = () => {
  const config = createMockUseIdpConfig().idpConfig!;
  const userAttributes = { email: { label: 'Email', is_required: true, sso_field: ['email'] } };
  return {
    ...config,
    strategies: Object.fromEntries(
      Object.entries(config.strategies).map(([key, value]) => [
        key,
        { ...value, user_attributes: userAttributes },
      ]),
    ),
  } as typeof config;
};

describe('SsoProviderCreate', () => {
  let mockCoreClient: ReturnType<typeof initMockCoreClient>;
  let queryClient: QueryClient;

  const renderCreate = (overrides?: Partial<SsoProviderCreateProps>) =>
    renderWithProviders(<SsoProviderCreate {...createMockSsoProviderCreateProps(overrides)} />, {
      queryClient,
    });

  beforeEach(() => {
    vi.clearAllMocks();
    mockCoreClient = initMockCoreClient();
    queryClient = createTestQueryClient();
    queryClient.setQueryData(idpConfigQueryKeys.config(), createMockIdpConfig());

    vi.spyOn(useCoreClientModule, 'useCoreClient').mockReturnValue({
      coreClient: mockCoreClient,
    });

    vi.spyOn(useConfigModule, 'useConfig').mockReturnValue(
      createMockUseConfig({
        config: {
          connection_deletion_behavior: 'allow',
          allowed_strategies: ['adfs', 'okta', 'samlp'],
        },
        filteredStrategies: ['adfs', 'okta', 'samlp'],
      }),
    );

    vi.spyOn(useIdpConfigModule, 'useIdpConfig').mockReturnValue(
      createMockUseIdpConfig({ idpConfig: createIdpConfigWithMappings() }),
    );
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('schema', () => {
    describe('when user submits provider details', () => {
      it('should validate fields with custom schema', async () => {
        const user = userEvent.setup();

        const customSchema = {
          strategy: {
            required: true,
            errorMessage: 'Strategy is required',
          },
        };

        renderCreate({ schema: customSchema });

        await waitForComponentToLoad();

        // Component should render without error with custom schema
        expect(screen.getByText(/steps.one/i)).toBeInTheDocument();

        // Select a strategy to test that custom schema is applied
        const wizardContent = screen.getByTestId('sso-provider-create-content');
        const strategyButtons = await waitForStrategyButtons();
        const firstStrategyButton = strategyButtons[0];
        expect(firstStrategyButton).toBeDefined();

        // Click the first strategy button
        await user.click(firstStrategyButton!);
        await waitFor(() => {
          expect(
            wizardContent.querySelector('[data-slot="stepper-step"][data-state="completed"]'),
          ).toBeInTheDocument();
        });

        await waitFor(() => {
          expect(
            screen.getByRole('button', {
              name: /previousbuttonlabel/i,
            }),
          ).toBeInTheDocument();
        });
      });
    });
  });

  describe('customMessages', () => {
    describe('when using custom message on step title', () => {
      it('should override step titles', async () => {
        const customMessages = {
          header: {
            title: 'Custom Header Title',
            back_button_text: 'Custom Back Button',
          },
        };

        renderCreate({ customMessages });

        await waitForComponentToLoad();

        expect(screen.getByText(customMessages.header.title)).toBeInTheDocument();
      });
    });
  });

  describe('styling', () => {
    describe('styling.classes', () => {
      describe('when classes are provided for SsoProviderCreate-wizard', () => {
        it('should apply the custom class to SsoProviderCreate-wizard', async () => {
          const customStyling = {
            variables: { common: {}, light: {}, dark: {} },
            classes: {
              'SsoProviderCreate-wizard': 'custom-wizard-class',
            },
          };

          const { container } = renderCreate({ styling: customStyling });

          await waitForComponentToLoad();

          await waitFor(() => {
            const wizardElement = container.querySelector('.custom-wizard-class');
            expect(wizardElement).toBeInTheDocument();
          });
        });
      });
    });
  });

  describe('createAction', () => {
    describe('createAction.disabled', () => {
      describe('when is true', () => {
        it('should disable create functionality', async () => {
          const user = userEvent.setup();
          const mockCreateAction = createMockCreateAction();
          mockCreateAction.disabled = true;

          renderCreate({ createAction: mockCreateAction });

          await waitForComponentToLoad();

          // 1. Select a strategy to enable next
          const strategyCards = await waitForStrategyButtons();
          const firstStrategyButton = strategyCards[0];
          expect(firstStrategyButton).toBeDefined();
          await user.click(firstStrategyButton!);

          await waitFor(() => {
            expect(screen.getByRole('button', { name: /nextbuttonlabel/i })).toBeInTheDocument();
          });

          // Fill provider details
          const nameInput = screen.getByRole('textbox', {
            name: /fields\.name\.label/i,
          });
          await user.type(nameInput, 'test-provider');
          const displayName = screen.getByRole('textbox', {
            name: /fields\.display_name\.label/i,
          });
          await user.type(displayName, 'test-provider-label');

          const providerNextButton = screen.getByRole('button', { name: /nextbuttonlabel/i });
          await user.click(providerNextButton);

          // Configure provider
          const adfsMetadataUrl = screen.getByRole('textbox', {
            name: /fields\.adfs\.meta_data_url\.label/i,
          });
          await user.type(adfsMetadataUrl, 'https://example.com/metadata');

          const adfsMetadataLocationUrl = screen.getByRole('textbox', {
            name: /fields\.adfs\.meta_data_location_url\.label/i,
          });
          await user.type(adfsMetadataLocationUrl, 'https://example.com/location');

          // Complete the wizard
          const completeButton = screen.getByRole('button', { name: /completebuttonlabel/i });
          await user.click(completeButton);
        });
      });

      describe('when is false', () => {
        it('should enable create functionality', async () => {
          const user = userEvent.setup();
          const mockCreateAction = createMockCreateAction();
          mockCreateAction.disabled = false;

          renderCreate({ createAction: mockCreateAction });

          await waitForComponentToLoad();

          // 1. Select a strategy to enable next
          const strategyCards = await waitForStrategyButtons();
          const firstStrategyButton = strategyCards[0];
          expect(firstStrategyButton).toBeDefined();
          await user.click(firstStrategyButton!);

          await waitFor(() => {
            expect(screen.getByRole('button', { name: /nextbuttonlabel/i })).toBeInTheDocument();
          });

          // Fill provider details
          const nameInput = screen.getByRole('textbox', {
            name: /fields\.name\.label/i,
          });
          await user.type(nameInput, 'test-provider');
          const displayName = screen.getByRole('textbox', {
            name: /fields\.display_name\.label/i,
          });
          await user.type(displayName, 'test-provider-label');

          const providerNextButton = screen.getByRole('button', { name: /nextbuttonlabel/i });
          await user.click(providerNextButton);

          // Configure provider
          const adfsMetadataUrl = screen.getByRole('textbox', {
            name: /fields\.adfs\.meta_data_url\.label/i,
          });
          await user.type(adfsMetadataUrl, 'https://example.com/metadata');

          const adfsMetadataLocationUrl = screen.getByRole('textbox', {
            name: /fields\.adfs\.meta_data_location_url\.label/i,
          });
          await user.type(adfsMetadataLocationUrl, 'https://example.com/location');

          // Complete the wizard
          const completeButton = screen.getByRole('button', { name: /completebuttonlabel/i });
          await user.click(completeButton);

          // Verify that the API was called because createAction is enabled
          await waitFor(() => {
            expect(
              mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.create,
            ).toHaveBeenCalled();
          });
        });
      });
    });

    describe('createAction.onBefore', () => {
      describe('when user completes wizard', () => {
        describe('when onBefore returns true', () => {
          it('should call onBefore and proceed with create', async () => {
            const user = userEvent.setup();
            const mockCreateAction = createMockCreateAction();
            mockCreateAction.onBefore = vi.fn(() => true);

            renderCreate({ createAction: mockCreateAction });

            await waitForComponentToLoad();

            // 1. Select a strategy to enable next
            const strategyCards = await waitForStrategyButtons();
            const firstStrategyButton = strategyCards[0];
            expect(firstStrategyButton).toBeDefined();
            await user.click(firstStrategyButton!);

            await waitFor(() => {
              expect(screen.getByRole('button', { name: /nextbuttonlabel/i })).toBeInTheDocument();
            });

            // Fill provider details
            const nameInput = screen.getByRole('textbox', {
              name: /fields\.name\.label/i,
            });
            await user.type(nameInput, 'test-provider');
            const displayName = screen.getByRole('textbox', {
              name: /fields\.display_name\.label/i,
            });
            await user.type(displayName, 'test-provider-label');

            const providerNextButton = screen.getByRole('button', { name: /nextbuttonlabel/i });
            await user.click(providerNextButton);
            // Configure provider (assuming at least one configurable field)
            const adfsMetadataUrl = screen.getByRole('textbox', {
              name: /fields\.adfs\.meta_data_url\.label/i,
            });
            await user.type(adfsMetadataUrl, 'https://example.com/metadata');

            const adfsMetadataLocationUrl = screen.getByRole('textbox', {
              name: /fields\.adfs\.meta_data_location_url\.label/i,
            });
            await user.type(adfsMetadataLocationUrl, 'https://example.com/location');

            // Complete the wizard
            const completeButton = screen.getByRole('button', { name: /completebuttonlabel/i });
            await user.click(completeButton);

            await waitFor(() => {
              expect(mockCreateAction.onBefore).toHaveBeenCalled();
            });
            await waitFor(() => {
              expect(
                mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.create,
              ).toHaveBeenCalled();
            });
          });
        });

        describe('when onBefore returns false', () => {
          it('should call onBefore and not proceed with create', async () => {
            const user = userEvent.setup();
            const mockCreateAction = createMockCreateAction();
            mockCreateAction.onBefore = vi.fn(() => false);

            renderCreate({ createAction: mockCreateAction });

            await waitForComponentToLoad();

            // 1. Select a strategy to enable next
            const strategyCards = await waitForStrategyButtons();
            const firstStrategyButton = strategyCards[0];
            expect(firstStrategyButton).toBeDefined();
            await user.click(firstStrategyButton!);

            await waitFor(() => {
              expect(screen.getByRole('button', { name: /nextbuttonlabel/i })).toBeInTheDocument();
            });

            // Fill provider details
            const nameInput = screen.getByRole('textbox', {
              name: /fields\.name\.label/i,
            });
            await user.type(nameInput, 'test-provider');
            const displayName = screen.getByRole('textbox', {
              name: /fields\.display_name\.label/i,
            });
            await user.type(displayName, 'test-provider-label');

            const providerNextButton = screen.getByRole('button', { name: /nextbuttonlabel/i });
            await user.click(providerNextButton);

            // Configure provider (assuming at least one configurable field)
            const adfsMetadataUrl = screen.getByRole('textbox', {
              name: /fields\.adfs\.meta_data_url\.label/i,
            });
            await user.type(adfsMetadataUrl, 'https://example.com/metadata');

            const adfsMetadataLocationUrl = screen.getByRole('textbox', {
              name: /fields\.adfs\.meta_data_location_url\.label/i,
            });
            await user.type(adfsMetadataLocationUrl, 'https://example.com/location');

            // Complete the wizard
            const completeButton = screen.getByRole('button', { name: /completebuttonlabel/i });
            await user.click(completeButton);

            // Verify onBefore was called
            await waitFor(() => {
              expect(mockCreateAction.onBefore).toHaveBeenCalled();
            });

            // Verify that the API was NOT called because onBefore returned false
            await waitFor(() => {
              expect(
                mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.create,
              ).not.toHaveBeenCalled();
            });
          });
        });
      });
    });

    describe('createAction.onAfter', () => {
      describe('when create is successful', () => {
        it('should call onAfter with created provider', async () => {
          const user = userEvent.setup();
          const mockCreateAction = createMockCreateAction();
          mockCreateAction.onAfter = vi.fn();

          renderCreate({ createAction: mockCreateAction });

          await waitForComponentToLoad();

          // 1. Select a strategy to enable next
          const strategyCards = await waitForStrategyButtons();

          const firstStrategyButton = strategyCards[0];
          expect(firstStrategyButton).toBeDefined();
          await user.click(firstStrategyButton!);

          await waitFor(() => {
            expect(screen.getByRole('button', { name: /nextbuttonlabel/i })).toBeInTheDocument();
          });

          // Fill provider details
          const nameInput = screen.getByRole('textbox', {
            name: /fields\.name\.label/i,
          });
          await user.type(nameInput, 'test-provider');
          const displayName = screen.getByRole('textbox', {
            name: /fields\.display_name\.label/i,
          });
          await user.type(displayName, 'test-provider-label');

          const providerNextButton = screen.getByRole('button', { name: /nextbuttonlabel/i });
          await user.click(providerNextButton);

          // Configure provider (assuming at least one configurable field)
          const adfsMetadataUrl = screen.getByRole('textbox', {
            name: /fields\.adfs\.meta_data_url\.label/i,
          });
          await user.type(adfsMetadataUrl, 'https://example.com/metadata');

          const adfsMetadataLocationUrl = screen.getByRole('textbox', {
            name: /fields\.adfs\.meta_data_location_url\.label/i,
          });
          await user.type(adfsMetadataLocationUrl, 'https://example.com/location');

          // Complete the wizard
          const completeButton = screen.getByRole('button', { name: /completebuttonlabel/i });
          await user.click(completeButton);

          // Verify that the create API was called
          await waitFor(() => {
            expect(
              mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.create,
            ).toHaveBeenCalled();
          });

          // Verify onAfter was called with the created provider
          await waitFor(() => {
            expect(mockCreateAction.onAfter).toHaveBeenCalled();
          });
        });
      });
    });
  });

  describe('domains', () => {
    const acme = createMockDomain({
      id: 'domain_acme',
      domain: 'acme.com',
      status: 'verified',
      identity_provider_association: 'unassociated',
    });
    const initech = createMockDomain({
      id: 'domain_initech',
      domain: 'initech.com',
      status: 'verified',
      identity_provider_association: 'unassociated',
    });
    const pending = createMockDomain({
      id: 'domain_pending',
      domain: 'pending.com',
      status: 'pending',
      identity_provider_association: 'unassociated',
    });
    const taken = createMockDomain({
      id: 'domain_taken',
      domain: 'taken.com',
      status: 'verified',
      identity_provider_association: 'associated',
    });

    const arrange = (mode: string | undefined, domains: Domain[] = [acme, initech]) => {
      const idpConfig = createIdpConfigWithMappings();
      const domainAliases = mode === undefined ? undefined : { domain_verification: mode };
      vi.spyOn(useIdpConfigModule, 'useIdpConfig').mockReturnValue(
        createMockUseIdpConfig({
          idpConfig: { ...idpConfig, domain_aliases_config: domainAliases } as typeof idpConfig,
        }),
      );
      const organization = mockCoreClient.getMyOrganizationApiClient().organization;
      (organization.domains.list as ReturnType<typeof vi.fn>).mockResolvedValue({
        response: { organization_domains: domains },
      });
    };

    const fillDetails = async (user: ReturnType<typeof userEvent.setup>) => {
      const strategyCards = await waitForStrategyButtons();
      await user.click(strategyCards[0]!);
      await user.type(
        await screen.findByRole('textbox', { name: /fields\.name\.label/i }),
        'test-provider',
      );
      await user.type(
        screen.getByRole('textbox', { name: /fields\.display_name\.label/i }),
        'test-provider-label',
      );
    };

    const goNext = (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByRole('button', { name: /nextbuttonlabel/i }));

    const completeConfigure = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.type(
        await screen.findByRole('textbox', { name: /fields\.adfs\.meta_data_url\.label/i }),
        'https://example.com/metadata',
      );
      await user.type(
        screen.getByRole('textbox', { name: /fields\.adfs\.meta_data_location_url\.label/i }),
        'https://example.com/location',
      );
      await user.click(screen.getByRole('button', { name: /completebuttonlabel/i }));
    };

    const createdWith = () =>
      vi.mocked(mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.create);

    const domainsInput = (label: string) => screen.getByRole('textbox', { name: label });
    const pickDomain = async (
      user: ReturnType<typeof userEvent.setup>,
      label: string,
      name: string,
    ) => {
      await user.click(domainsInput(label));
      await user.click(await screen.findByRole('button', { name: name }));
    };

    describe('when the mode is required', () => {
      it('should block Next with an error until a domain is chosen, then create with it', async () => {
        const user = userEvent.setup();
        arrange('required');
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        await goNext(user);

        expect(await screen.findByText('fields.domains.error')).toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: /fields\.adfs/i })).not.toBeInTheDocument();

        await pickDomain(user, 'fields.domains.label', 'acme.com');
        await goNext(user);
        await completeConfigure(user);

        await waitFor(() => {
          expect(createdWith()).toHaveBeenCalledWith(
            expect.objectContaining({ domains: ['acme.com'] }),
          );
        });
      });

      it('should offer the domains that load after the step is shown', async () => {
        const user = userEvent.setup();
        arrange('required');
        let resolveDomains: (value: unknown) => void = () => {};
        const organization = mockCoreClient.getMyOrganizationApiClient().organization;
        (organization.domains.list as ReturnType<typeof vi.fn>).mockReturnValue(
          new Promise((resolve) => {
            resolveDomains = resolve;
          }),
        );
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        await act(async () => {
          resolveDomains({ response: { organization_domains: [acme] } });
        });
        await user.click(domainsInput('fields.domains.label'));

        expect(await screen.findByRole('button', { name: 'acme.com' })).toBeInTheDocument();
      });

      it('should send every chosen domain', async () => {
        const user = userEvent.setup();
        arrange('required');
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        await user.click(domainsInput('fields.domains.label'));
        await user.click(await screen.findByRole('button', { name: 'acme.com' }));
        await user.click(await screen.findByRole('button', { name: 'initech.com' }));
        await goNext(user);
        await completeConfigure(user);

        await waitFor(() => {
          expect(createdWith()).toHaveBeenCalledWith(
            expect.objectContaining({ domains: ['acme.com', 'initech.com'] }),
          );
        });
      });

      it('should offer only verified domains that no provider holds', async () => {
        const user = userEvent.setup();
        arrange('required', [acme, pending, taken]);
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        await user.click(domainsInput('fields.domains.label'));

        expect(await screen.findByRole('button', { name: 'acme.com' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'pending.com' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'taken.com' })).not.toBeInTheDocument();
      });

      it('should explain that a domain must be verified first when there is none', async () => {
        const user = userEvent.setup();
        arrange('required', [pending, taken]);
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        expect(await screen.findByText('alerts.no_verified_domains.title')).toBeInTheDocument();
        expect(
          screen.getByRole('link', { name: 'alerts.no_verified_domains.description' }),
        ).toHaveAttribute('target', '_blank');

        await goNext(user);

        expect(await screen.findByText('fields.domains.error')).toBeInTheDocument();
        expect(createdWith()).not.toHaveBeenCalled();
      });

      it('should not show the alert while domains exist', async () => {
        const user = userEvent.setup();
        arrange('required');
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        await user.click(domainsInput('fields.domains.label'));

        expect(screen.queryByText('alerts.no_verified_domains.title')).not.toBeInTheDocument();
      });

      it('should not claim there is no verified domain when the domains fail to load', async () => {
        const user = userEvent.setup();
        arrange('required');
        const organization = mockCoreClient.getMyOrganizationApiClient().organization;
        (organization.domains.list as ReturnType<typeof vi.fn>).mockRejectedValue(
          new Error('Request failed'),
        );
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        await waitFor(() => {
          expect(organization.domains.list).toHaveBeenCalled();
        });

        expect(screen.queryByText('alerts.no_verified_domains.title')).not.toBeInTheDocument();
      });

      it('should lead to the domains docs from the helper link', async () => {
        const user = userEvent.setup();
        arrange('required');
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        const link = screen.getByRole('link', { name: 'fields.domains.learn_more' });

        expect(link).toHaveAttribute('href', expect.stringContaining('configure-org-domains'));
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      });

      it('should disable the field and explain it without permission to list domains', async () => {
        const user = userEvent.setup();
        arrange('required');
        renderWithProviders(<SsoProviderCreate {...createMockSsoProviderCreateProps()} />, {
          queryClient,
          permissions: ALL_MY_ORG_PERMISSIONS.filter((p) => p !== 'read:my_org:domains'),
        });
        await waitForComponentToLoad();
        await fillDetails(user);

        expect(domainsInput('fields.domains.label')).toBeDisabled();
        expect(screen.getByText('fields.domains.no_permission')).toBeInTheDocument();
        expect(screen.queryByText('alerts.no_verified_domains.title')).not.toBeInTheDocument();
        expect(
          (
            mockCoreClient.getMyOrganizationApiClient().organization.domains.list as ReturnType<
              typeof vi.fn
            >
          ).mock.calls,
        ).toHaveLength(0);
      });
    });

    describe('when the mode is optional', () => {
      it('should offer the optional field and create without domains when none is chosen', async () => {
        const user = userEvent.setup();
        arrange('optional');
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        expect(domainsInput('fields.domains.label_optional')).toBeEnabled();
        expect(screen.queryByText('alerts.no_verified_domains.title')).not.toBeInTheDocument();

        await goNext(user);
        await completeConfigure(user);

        await waitFor(() => {
          expect(createdWith()).toHaveBeenCalled();
        });
        expect(createdWith().mock.calls[0]?.[0]).not.toHaveProperty('domains');
      });

      it('should send the domains that were chosen', async () => {
        const user = userEvent.setup();
        arrange('optional');
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        await pickDomain(user, 'fields.domains.label_optional', 'initech.com');
        await goNext(user);
        await completeConfigure(user);

        await waitFor(() => {
          expect(createdWith()).toHaveBeenCalledWith(
            expect.objectContaining({ domains: ['initech.com'] }),
          );
        });
      });

      it('should not show the verify-first alert when there are no domains', async () => {
        const user = userEvent.setup();
        arrange('optional', []);
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        expect(domainsInput('fields.domains.label_optional')).toBeInTheDocument();
        expect(screen.queryByText('alerts.no_verified_domains.title')).not.toBeInTheDocument();
      });

      it('should hide the field without permission to list domains', async () => {
        const user = userEvent.setup();
        arrange('optional');
        renderWithProviders(<SsoProviderCreate {...createMockSsoProviderCreateProps()} />, {
          queryClient,
          permissions: ALL_MY_ORG_PERMISSIONS.filter((p) => p !== 'read:my_org:domains'),
        });
        await waitForComponentToLoad();
        await fillDetails(user);

        expect(screen.queryByText('fields.domains.label_optional')).not.toBeInTheDocument();
      });

      it('should keep the chosen domains when going back and forth', async () => {
        const user = userEvent.setup();
        arrange('optional');
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);
        await pickDomain(user, 'fields.domains.label_optional', 'acme.com');

        await goNext(user);
        await user.click(await screen.findByRole('button', { name: /previousbuttonlabel/i }));

        expect(await screen.findByText('acme.com')).toBeInTheDocument();
      });
    });

    describe.each([
      ['the mode is none', 'none'],
      ['the configuration does not report a mode', undefined],
      ['the mode is not a known one', 'strict'],
    ])('when %s', (_label, mode) => {
      it('should neither show the field nor send domains', async () => {
        const user = userEvent.setup();
        arrange(mode);
        renderCreate();
        await waitForComponentToLoad();
        await fillDetails(user);

        expect(screen.queryByText(/fields\.domains\.label/)).not.toBeInTheDocument();

        await goNext(user);
        await completeConfigure(user);

        await waitFor(() => {
          expect(createdWith()).toHaveBeenCalled();
        });
        expect(createdWith().mock.calls[0]?.[0]).not.toHaveProperty('domains');
        expect(
          (
            mockCoreClient.getMyOrganizationApiClient().organization.domains.list as ReturnType<
              typeof vi.fn
            >
          ).mock.calls,
        ).toHaveLength(0);
      });
    });
  });

  describe('guidedSetup', () => {
    const CREATED_PROVIDER = {
      id: 'con_123',
      name: 'my-okta',
      strategy: 'okta',
      options: {},
      attributes: [
        {
          user_attribute_profile_id: 'email',
          label: 'Email',
          description: 'Email',
          sso_field: ['email'],
          is_required: true,
        },
      ],
    } as unknown as IdpKnownResponse;

    const guidedSetupButton = () =>
      screen.queryByRole('button', { name: 'guided_setup_button_text' });
    const pageTitle = () => document.querySelector('[data-slot="sso-guided-setup-page-title"]');
    const domainInput = () => screen.getByRole('textbox', { name: /fields\.okta\.domain\.label/i });

    const goToConfigureStep = async (
      user: ReturnType<typeof userEvent.setup>,
      strategyName = 'Okta',
    ) => {
      await waitForComponentToLoad();
      const strategyButtons = await waitForStrategyButtons();
      const strategyButton = Array.from(strategyButtons).find((button) =>
        button.textContent?.includes(strategyName),
      );
      await user.click(strategyButton!);
      await user.type(screen.getByRole('textbox', { name: /fields\.name\.label/i }), 'my-okta');
      await user.type(
        screen.getByRole('textbox', { name: /fields\.display_name\.label/i }),
        'My Okta',
      );
      await user.click(screen.getByRole('button', { name: /nextbuttonlabel/i }));
      await screen.findByRole('button', { name: /completebuttonlabel/i });
    };

    const fillOktaConnection = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.type(domainInput(), 'acme.okta.com');
      await user.type(
        screen.getByRole('textbox', { name: /fields\.okta\.client_id\.label/i }),
        'client-id',
      );
      await user.type(screen.getByLabelText(/fields\.okta\.client_secret\.label/i), 'secret');
    };

    it('is offered by default', async () => {
      const user = userEvent.setup();
      renderCreate();

      await goToConfigureStep(user);

      expect(await screen.findByRole('button', { name: 'guided_setup_button_text' })).toBeVisible();
    });

    it('is not offered when disabled', async () => {
      const user = userEvent.setup();
      renderCreate({ hideGuidedSetup: true });

      await goToConfigureStep(user);

      expect(guidedSetupButton()).not.toBeInTheDocument();
    });

    it('is not offered without permission to read the configuration', async () => {
      const user = userEvent.setup();
      renderWithProviders(<SsoProviderCreate {...createMockSsoProviderCreateProps()} />, {
        queryClient,
        permissions: ALL_MY_ORG_PERMISSIONS.filter((p) => p !== 'read:my_org:configuration'),
      });

      await goToConfigureStep(user);

      expect(guidedSetupButton()).not.toBeInTheDocument();
    });

    it('opens guided setup on the same page with the values entered so far', async () => {
      const user = userEvent.setup();
      renderCreate();
      await goToConfigureStep(user);
      await user.type(domainInput(), 'acme.okta.com');

      await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));

      await waitFor(() => expect(pageTitle()).toHaveTextContent('Create Application'));
      expect(
        screen.queryByRole('button', { name: /completebuttonlabel/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByDisplayValue('https://test-domain.auth0.com/login/callback'),
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /^next$/ }));
      expect(pageTitle()).toHaveTextContent('Configure Connection');
      expect(domainInput()).toHaveValue('acme.okta.com');
    });

    it('leaves the SAML service provider values out of the guided form', async () => {
      const user = userEvent.setup();
      renderCreate();
      await goToConfigureStep(user, 'Custom SAML');
      expect(screen.getByText('fields.samlp.acs_url.label')).toBeInTheDocument();

      await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));
      await waitFor(() => expect(pageTitle()).toHaveTextContent('Create Application'));
      await user.click(screen.getByRole('button', { name: /^next$/ }));

      expect(pageTitle()).toHaveTextContent('Configure Connection');
      for (const field of ['callback_url', 'acs_url', 'sp_metadata_url', 'sp_issuer_urn']) {
        expect(screen.queryByText(`fields.samlp.${field}.label`)).not.toBeInTheDocument();
      }
    });

    describe('with deprecated instructions', () => {
      beforeEach(() => {
        const { identityProviderInstructions } =
          mockCoreClient.getMyOrganizationApiClient().organization.configuration;
        vi.mocked(identityProviderInstructions.get).mockResolvedValue(
          createMockIdpInstructions('okta', {
            version_info: { version: '1', lifecycle_status: 'deprecated' },
          }),
        );
      });

      it('disables guided setup and explains why', async () => {
        const user = userEvent.setup();
        renderCreate();
        await goToConfigureStep(user);

        const button = await screen.findByRole('button', { name: 'guided_setup_button_text' });
        expect(button).toBeDisabled();
        await user.hover(button.parentElement!);
        expect((await screen.findAllByText('lifecycle.deprecated')).length).toBeGreaterThan(0);
      });

      it('keeps it disabled without the explanation when lifecycle warnings are hidden', async () => {
        const user = userEvent.setup();
        renderCreate({ guidedSetup: { hideLifecycleWarnings: true } });
        await goToConfigureStep(user);

        const button = await screen.findByRole('button', { name: 'guided_setup_button_text' });
        expect(button).toBeDisabled();
        await user.hover(button);
        expect(screen.queryByText('lifecycle.deprecated')).not.toBeInTheDocument();
      });
    });

    it('keeps the configure values when moving between pages', async () => {
      const user = userEvent.setup();
      renderCreate();
      await goToConfigureStep(user);
      await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));
      await waitFor(() => expect(pageTitle()).toHaveTextContent('Create Application'));
      await user.click(screen.getByRole('button', { name: /^next$/ }));

      await user.type(domainInput(), 'acme.okta.com');
      await user.click(screen.getByRole('button', { name: /create application/i }));
      expect(pageTitle()).toHaveTextContent('Create Application');
      await user.click(screen.getByRole('button', { name: /^next$/ }));

      expect(domainInput()).toHaveValue('acme.okta.com');
    });

    it('creates the provider mid-flow and runs the guided onAfter callbacks', async () => {
      const user = userEvent.setup();
      const createAction = createMockCreateAction();
      const guidedCreateAfter = vi.fn();
      const guidedDone = vi.fn();
      const createApi = mockCoreClient.getMyOrganizationApiClient().organization.identityProviders
        .create as ReturnType<typeof vi.fn>;
      createApi.mockResolvedValueOnce(CREATED_PROVIDER);
      renderCreate({
        createAction,
        createGuidedSetupAction: { onAfter: guidedCreateAfter },
        completeGuidedSetupAction: { onAfter: guidedDone },
      });
      await goToConfigureStep(user);
      await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));
      await waitFor(() => expect(pageTitle()).toHaveTextContent('Create Application'));
      await user.click(screen.getByRole('button', { name: /^next$/ }));
      await fillOktaConnection(user);

      await user.click(screen.getByRole('button', { name: /^create_provider$/ }));
      await user.click(await screen.findByRole('button', { name: 'create_modal.proceed' }));

      await waitFor(() => expect(pageTitle()).toHaveTextContent('Claims Mapping'));
      expect(createApi).toHaveBeenCalledTimes(1);
      expect(createApi.mock.calls[0]![0]).toMatchObject({
        strategy: 'okta',
        name: 'my-okta',
        display_name: 'My Okta',
      });
      expect(guidedCreateAfter).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'my-okta', strategy: 'okta' }),
        CREATED_PROVIDER,
      );
      expect(guidedDone).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: /^next$/ }));
      await user.click(screen.getByRole('button', { name: /^next$/ }));
      await user.click(screen.getByRole('button', { name: /^done$/ }));

      expect(guidedDone).toHaveBeenCalledTimes(1);
      expect(guidedDone).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'my-okta', strategy: 'okta' }),
        CREATED_PROVIDER,
      );
      expect(createAction.onAfter).not.toHaveBeenCalled();
    });

    describe('Change Provider', () => {
      const changeProviderButton = () =>
        screen.queryByRole('button', { name: /change_provider_button_text/ });
      const nameInput = () => screen.getByRole('textbox', { name: /fields\.name\.label/i });

      const openGuidedSetup = async (user: ReturnType<typeof userEvent.setup>) => {
        await goToConfigureStep(user);
        await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));
        await waitFor(() => expect(pageTitle()).toHaveTextContent('Create Application'));
      };

      const pickStrategy = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
        const strategyButtons = await waitForStrategyButtons();
        const button = Array.from(strategyButtons).find((b) => b.textContent?.includes(name));
        await user.click(button!);
      };

      it('is shown only during guided setup', async () => {
        const user = userEvent.setup();
        renderCreate();
        await goToConfigureStep(user);
        expect(changeProviderButton()).not.toBeInTheDocument();

        await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));

        expect(
          await screen.findByRole('button', { name: /change_provider_button_text/ }),
        ).toBeVisible();
      });

      it('returns to provider selection and keeps the details for the same provider', async () => {
        const user = userEvent.setup();
        renderCreate();
        await openGuidedSetup(user);

        await user.click(changeProviderButton()!);

        expect(pageTitle()).not.toBeInTheDocument();
        expect(changeProviderButton()).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'header.title' })).toHaveFocus();
        await pickStrategy(user, 'Okta');
        expect(nameInput()).toHaveValue('my-okta');
      });

      it('clears the details when a different provider is picked', async () => {
        const user = userEvent.setup();
        renderCreate();
        await openGuidedSetup(user);

        await user.click(changeProviderButton()!);
        await pickStrategy(user, 'Custom SAML');

        expect(nameInput()).toHaveValue('');
      });

      it('is hidden once the provider is created', async () => {
        const user = userEvent.setup();
        const createApi = mockCoreClient.getMyOrganizationApiClient().organization.identityProviders
          .create as ReturnType<typeof vi.fn>;
        createApi.mockResolvedValueOnce(CREATED_PROVIDER);
        renderCreate();
        await openGuidedSetup(user);
        await user.click(screen.getByRole('button', { name: /^next$/ }));
        await fillOktaConnection(user);

        await user.click(screen.getByRole('button', { name: /^create_provider$/ }));
        await user.click(await screen.findByRole('button', { name: 'create_modal.proceed' }));

        await waitFor(() => expect(pageTitle()).toHaveTextContent('Claims Mapping'));
        expect(changeProviderButton()).not.toBeInTheDocument();
      });
    });

    it('offers the provider test on the last page once the provider exists', async () => {
      const user = userEvent.setup();
      const createApi = mockCoreClient.getMyOrganizationApiClient().organization.identityProviders
        .create as ReturnType<typeof vi.fn>;
      createApi.mockResolvedValueOnce(CREATED_PROVIDER);
      renderCreate();
      await goToConfigureStep(user);
      await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));
      await waitFor(() => expect(pageTitle()).toHaveTextContent('Create Application'));
      await user.click(screen.getByRole('button', { name: /^next$/ }));
      await fillOktaConnection(user);
      await user.click(screen.getByRole('button', { name: /^create_provider$/ }));
      await user.click(await screen.findByRole('button', { name: 'create_modal.proceed' }));
      await waitFor(() => expect(pageTitle()).toHaveTextContent('Claims Mapping'));

      await user.click(screen.getByRole('button', { name: /^next$/ }));
      await user.click(screen.getByRole('button', { name: /^next$/ }));

      expect(pageTitle()).toHaveTextContent('Test SSO');
      expect(screen.getByRole('button', { name: 'test_button_label' })).toBeEnabled();
      expect(screen.getByText('test_connection.instructions')).toBeInTheDocument();
      expect(screen.getByText('test_connection.keep_open')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'title' })).not.toBeInTheDocument();
    });

    describe('connection access set in the advanced form', () => {
      const createThroughGuidedSetup = async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));
        await waitFor(() => expect(pageTitle()).toHaveTextContent('Create Application'));
        await user.click(screen.getByRole('button', { name: /^next$/ }));
        await fillOktaConnection(user);
        await user.click(screen.getByRole('button', { name: /^create_provider$/ }));
        await user.click(await screen.findByRole('button', { name: 'create_modal.proceed' }));
      };

      it('sends third-party access set before switching to guided setup', async () => {
        vi.spyOn(useConfigModule, 'useConfig').mockReturnValue(
          createMockUseConfig({
            config: { connection_deletion_behavior: 'allow', allowed_strategies: ['okta'] },
            filteredStrategies: ['okta'],
            showThirdPartyAccess: true,
          }),
        );
        const createApi = mockCoreClient.getMyOrganizationApiClient().organization.identityProviders
          .create as ReturnType<typeof vi.fn>;
        createApi.mockResolvedValueOnce(CREATED_PROVIDER);
        const user = userEvent.setup();
        renderCreate();
        await goToConfigureStep(user);
        await user.click(screen.getByRole('checkbox', { name: 'label' }));

        await createThroughGuidedSetup(user);

        await waitFor(() => expect(createApi).toHaveBeenCalledTimes(1));
        expect(createApi.mock.calls[0]![0]).toMatchObject({
          use_for_third_party_client_access: true,
        });
      });

      it('leaves out access fields the advanced form never showed', async () => {
        const createApi = mockCoreClient.getMyOrganizationApiClient().organization.identityProviders
          .create as ReturnType<typeof vi.fn>;
        createApi.mockResolvedValueOnce(CREATED_PROVIDER);
        const user = userEvent.setup();
        renderCreate();
        await goToConfigureStep(user);

        await createThroughGuidedSetup(user);

        await waitFor(() => expect(createApi).toHaveBeenCalledTimes(1));
        expect(createApi.mock.calls[0]![0].use_for_third_party_client_access).toBeUndefined();
      });
    });

    it('locks the configure form once the provider is created', async () => {
      const user = userEvent.setup();
      const createApi = mockCoreClient.getMyOrganizationApiClient().organization.identityProviders
        .create as ReturnType<typeof vi.fn>;
      createApi.mockResolvedValueOnce(CREATED_PROVIDER);
      renderCreate();
      await goToConfigureStep(user);
      await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));
      await waitFor(() => expect(pageTitle()).toHaveTextContent('Create Application'));
      await user.click(screen.getByRole('button', { name: /^next$/ }));
      await fillOktaConnection(user);
      await user.click(screen.getByRole('button', { name: /^create_provider$/ }));
      await user.click(await screen.findByRole('button', { name: 'create_modal.proceed' }));
      await waitFor(() => expect(pageTitle()).toHaveTextContent('Claims Mapping'));

      await user.click(screen.getByRole('button', { name: /Configure Connection/ }));

      expect(pageTitle()).toHaveTextContent('Configure Connection');
      expect(domainInput()).toHaveValue('acme.okta.com');
      expect(domainInput()).toHaveAttribute('readonly');
    });

    describe('SAML and ADFS connection source', () => {
      const openGuidedConfigure = async (
        user: ReturnType<typeof userEvent.setup>,
        strategyName: string,
      ) => {
        await goToConfigureStep(user, strategyName);
        await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));
        await waitFor(() => expect(pageTitle()).toBeInTheDocument());
        while (!pageTitle()?.textContent?.includes('Configure Connection')) {
          await user.click(screen.getByRole('button', { name: /^next$/ }));
        }
      };
      const source = (strategy: 'samlp' | 'adfs', name: 'meta_data_url' | 'meta_data_file') =>
        screen.getByRole('radio', {
          name: `fields.${strategy}.meta_data_source.options.${name}.label`,
        });

      it('keeps the SAML metadata URL and manual values apart', async () => {
        const user = userEvent.setup();
        renderCreate();
        await openGuidedConfigure(user, 'Custom SAML');
        const metadataUrl = () =>
          screen.getByRole('textbox', { name: /fields\.samlp\.meta_data_url\.label/i });
        const signInUrl = () =>
          screen.getByRole('textbox', { name: /fields\.samlp\.single_sign_on_login_url\.label/i });

        await user.type(metadataUrl(), 'https://idp.example.com/metadata');
        await user.click(source('samlp', 'meta_data_file'));
        await user.type(signInUrl(), 'https://idp.example.com/sso');
        await user.click(source('samlp', 'meta_data_url'));
        expect(metadataUrl()).toHaveValue('https://idp.example.com/metadata');
        await user.click(source('samlp', 'meta_data_file'));
        expect(signInUrl()).toHaveValue('https://idp.example.com/sso');
      });

      it('creates a SAML provider from the selected source only', async () => {
        const createApi = mockCoreClient.getMyOrganizationApiClient().organization.identityProviders
          .create as ReturnType<typeof vi.fn>;
        createApi.mockResolvedValueOnce({ ...CREATED_PROVIDER, strategy: 'samlp' });
        const user = userEvent.setup();
        renderCreate();
        await openGuidedConfigure(user, 'Custom SAML');
        await user.type(
          screen.getByRole('textbox', { name: /fields\.samlp\.meta_data_url\.label/i }),
          'https://idp.example.com/metadata',
        );
        await user.click(source('samlp', 'meta_data_file'));
        await user.type(
          screen.getByRole('textbox', { name: /fields\.samlp\.single_sign_on_login_url\.label/i }),
          'https://idp.example.com/sso',
        );
        await user.click(source('samlp', 'meta_data_url'));

        await user.click(screen.getByRole('button', { name: /^create_provider$/ }));
        await user.click(await screen.findByRole('button', { name: 'create_modal.proceed' }));

        await waitFor(() => expect(createApi).toHaveBeenCalledTimes(1));
        const body = JSON.stringify(createApi.mock.calls[0]![0]);
        expect(body).toContain('https://idp.example.com/metadata');
        expect(body).not.toContain('https://idp.example.com/sso');
      });

      it('shows the ADFS source as radios and keeps the ADFS URL values', async () => {
        const user = userEvent.setup();
        renderCreate();
        await openGuidedConfigure(user, 'ADFS');
        const server = () =>
          screen.getByRole('textbox', { name: /fields\.adfs\.meta_data_url\.label/i });

        await user.type(server(), 'https://adfs.example.com');
        await user.click(source('adfs', 'meta_data_file'));
        await user.click(source('adfs', 'meta_data_url'));

        expect(server()).toHaveValue('https://adfs.example.com');
      });
    });

    describe('strategies with connection access fields in the wizard', () => {
      it('sends third-party and Cross App Access set for ADFS before switching to guided setup', async () => {
        vi.spyOn(useConfigModule, 'useConfig').mockReturnValue(
          createMockUseConfig({
            config: { connection_deletion_behavior: 'allow', allowed_strategies: ['adfs'] },
            filteredStrategies: ['adfs'],
            showThirdPartyAccess: true,
          }),
        );
        vi.spyOn(useIdpConfigModule, 'useIdpConfig').mockReturnValue(
          createMockUseIdpConfig({
            idpConfig: createIdpConfigWithMappings(),
            showCrossAppAccess: vi.fn(() => true),
            isCrossAppAccessReadOnly: vi.fn(() => false),
          }),
        );
        const createApi = mockCoreClient.getMyOrganizationApiClient().organization.identityProviders
          .create as ReturnType<typeof vi.fn>;
        createApi.mockResolvedValueOnce({ ...CREATED_PROVIDER, strategy: 'adfs' });
        const user = userEvent.setup();
        renderCreate();
        await goToConfigureStep(user, 'ADFS');
        const [thirdParty, crossAppAccess] = screen.getAllByRole('checkbox', { name: 'label' });
        await user.click(thirdParty!);
        await user.click(crossAppAccess!);

        await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));
        await waitFor(() => expect(pageTitle()).toBeInTheDocument());
        while (!pageTitle()?.textContent?.includes('Configure Connection')) {
          await user.click(screen.getByRole('button', { name: /^next$/ }));
        }
        expect(screen.queryByRole('checkbox', { name: 'label' })).not.toBeInTheDocument();
        await user.type(
          screen.getByRole('textbox', { name: /fields\.adfs\.meta_data_url\.label/i }),
          'https://adfs.example.com',
        );
        await user.click(screen.getByRole('button', { name: /^create_provider$/ }));
        await user.click(await screen.findByRole('button', { name: 'create_modal.proceed' }));

        await waitFor(() => expect(createApi).toHaveBeenCalledTimes(1));
        expect(createApi.mock.calls[0]![0]).toMatchObject({
          strategy: 'adfs',
          use_for_third_party_client_access: true,
          cross_app_access_resource_app: { status: 'enabled' },
        });
      });
    });

    it('stays on the configure page when creating fails', async () => {
      const user = userEvent.setup();
      const createAction = createMockCreateAction();
      const createApi = mockCoreClient.getMyOrganizationApiClient().organization.identityProviders
        .create as ReturnType<typeof vi.fn>;
      createApi.mockRejectedValueOnce(new Error('boom'));
      renderCreate({ createAction });
      await goToConfigureStep(user);
      await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));
      await waitFor(() => expect(pageTitle()).toHaveTextContent('Create Application'));
      await user.click(screen.getByRole('button', { name: /^next$/ }));
      await fillOktaConnection(user);

      await user.click(screen.getByRole('button', { name: /^create_provider$/ }));
      await user.click(await screen.findByRole('button', { name: 'create_modal.proceed' }));

      await waitFor(() => expect(createApi).toHaveBeenCalledTimes(1));
      await waitFor(() =>
        expect(
          screen.queryByRole('button', { name: 'create_modal.proceed' }),
        ).not.toBeInTheDocument(),
      );
      expect(pageTitle()).toHaveTextContent('Configure Connection');
      expect(createAction.onAfter).not.toHaveBeenCalled();
    });

    describe('attribute mappings', () => {
      const ADFS_USER_ATTRIBUTES = {
        email: {
          label: 'Email',
          description: 'Email',
          is_required: true,
          sso_field: ['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'],
        },
        given_name: {
          label: 'Given Name',
          description: 'First name',
          is_required: false,
          sso_field: ['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname'],
        },
      };

      const mockIdpConfig = (idpConfig: unknown) => {
        vi.spyOn(useIdpConfigModule, 'useIdpConfig').mockReturnValue(
          createMockUseIdpConfig({
            idpConfig: idpConfig as ReturnType<typeof createMockUseIdpConfig>['idpConfig'],
          }),
        );
      };

      const withAdfsUserAttributes = (userAttributes: Record<string, unknown>) => {
        const base = createMockUseIdpConfig().idpConfig!;
        return {
          ...base,
          strategies: {
            ...base.strategies,
            adfs: {
              enabled_features: [],
              provisioning_methods: [],
              user_attributes: userAttributes,
            },
          },
        };
      };

      const openAdfsGuidedSetup = async (user: ReturnType<typeof userEvent.setup>) => {
        renderCreate();
        await goToConfigureStep(user, 'ADFS');
        await user.click(await screen.findByRole('button', { name: 'guided_setup_button_text' }));
        await waitFor(() => expect(pageTitle()).toHaveTextContent('Create Application'));
      };

      it('shows the mappings from the configuration before the provider exists', async () => {
        mockIdpConfig(withAdfsUserAttributes(ADFS_USER_ATTRIBUTES));
        const user = userEvent.setup();
        await openAdfsGuidedSetup(user);

        await user.click(screen.getByRole('button', { name: /^next$/ }));

        expect(pageTitle()).toHaveTextContent('Configure Claims Issuance Policy');
        expect(screen.getByText('Email')).toBeInTheDocument();
        expect(
          screen.getByDisplayValue(
            'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
          ),
        ).toBeInTheDocument();
        expect(screen.queryByText('attribute_mapping_pending')).not.toBeInTheDocument();
      });

      it('skips the mapping page when the configuration has no mappings', async () => {
        mockIdpConfig(withAdfsUserAttributes({}));
        const user = userEvent.setup();
        await openAdfsGuidedSetup(user);

        expect(screen.queryByText('Configure Claims Issuance Policy')).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /^next$/ }));
        expect(pageTitle()).toHaveTextContent('Configure Connection');
      });

      it('leaves the wizard working when the configuration has a malformed attribute', async () => {
        mockIdpConfig(withAdfsUserAttributes({ email: null, name: { sso_field: 'name' } }));
        const user = userEvent.setup();
        renderCreate();

        await goToConfigureStep(user, 'ADFS');

        expect(
          await screen.findByRole('button', { name: 'guided_setup_button_text' }),
        ).toBeInTheDocument();
      });

      it.each([
        ['the configuration is missing', null],
        ['the strategy has no user attribute profile', 'omitted'],
      ])('blocks on the mapping page when %s', async (_case, variant) => {
        const config = createMockUseIdpConfig().idpConfig!;
        const refetchIdpConfig = vi.fn(async () => undefined);
        vi.spyOn(useIdpConfigModule, 'useIdpConfig').mockReturnValue(
          createMockUseIdpConfig({
            idpConfig: (variant === null ? null : config) as typeof config,
            refetchIdpConfig,
          }),
        );
        const user = userEvent.setup();
        await openAdfsGuidedSetup(user);

        await user.click(screen.getByRole('button', { name: /^next$/ }));

        expect(pageTitle()).toHaveTextContent('Configure Claims Issuance Policy');
        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('attribute_mapping_unavailable_title');
        expect(alert).toHaveTextContent('attribute_mapping_unavailable');
        expect(screen.queryByRole('button', { name: /^next$/ })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'attribute_mapping_retry' }));
        expect(refetchIdpConfig).toHaveBeenCalledTimes(1);
      });

      it('offers a retry and does not block Next when the configuration fails to load', async () => {
        const refetchIdpConfig = vi.fn(async () => undefined);
        vi.spyOn(useIdpConfigModule, 'useIdpConfig').mockReturnValue(
          createMockUseIdpConfig({ idpConfig: null, isIdpConfigError: true, refetchIdpConfig }),
        );
        const user = userEvent.setup();
        await openAdfsGuidedSetup(user);

        await user.click(screen.getByRole('button', { name: /^next$/ }));

        expect(pageTitle()).toHaveTextContent('Configure Claims Issuance Policy');
        expect(screen.getByRole('alert')).toHaveTextContent('attribute_mapping_load_failed_title');
        expect(screen.getByRole('alert')).toHaveTextContent('attribute_mapping_load_failed');
        expect(screen.getByRole('button', { name: /^next$/ })).toBeEnabled();

        await user.click(screen.getByRole('button', { name: 'attribute_mapping_retry' }));
        expect(refetchIdpConfig).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('backButton', () => {
    describe('when backButton is provided', () => {
      it('should render back button', async () => {
        const mockBackButton = createMockBackButton();

        renderCreate({ backButton: mockBackButton });

        await waitForComponentToLoad();

        const backButton = screen.queryByRole('button', { name: /back/i });
        expect(backButton).toBeInTheDocument();
      });
    });

    describe('when backButton is not provided', () => {
      it('should not render back button', async () => {
        renderCreate();

        await waitForComponentToLoad();

        const backButton = screen.queryByRole('button', { name: /back/i });
        expect(backButton).not.toBeInTheDocument();
      });
    });

    describe('when backButton is clicked', () => {
      it('should call backButton.onClick', async () => {
        const user = userEvent.setup();
        const mockBackButton = createMockBackButton();

        renderCreate({ backButton: mockBackButton });

        await waitForComponentToLoad();

        const backButton = screen.getByRole('button', { name: /back/i });
        await user.click(backButton);

        expect(mockBackButton.onClick).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('onNext', () => {
    describe('when user navigates to next step', () => {
      describe('when onNext returns true', () => {
        it('should proceed to next step', async () => {
          const user = userEvent.setup();
          const onNext = vi.fn(() => true);

          renderCreate({ onNext });

          await waitForComponentToLoad();

          // Select a strategy to enable next
          const strategyCards = await waitForStrategyButtons();
          const firstStrategyButton = strategyCards[0];
          expect(firstStrategyButton).toBeDefined();
          await user.click(firstStrategyButton!);

          await waitFor(() => {
            expect(onNext).toHaveBeenCalled();
          });
        });
      });

      describe('when onNext returns false', () => {
        it('should not proceed to next step', async () => {
          const user = userEvent.setup();
          const onNext = vi.fn(() => false);

          renderCreate({ onNext });

          await waitForComponentToLoad();

          // Select a strategy
          const strategyCards = await waitForStrategyButtons();
          const firstStrategyButton = strategyCards[0];
          expect(firstStrategyButton).toBeDefined();
          await user.click(firstStrategyButton!);

          await waitFor(() => {
            expect(onNext).toHaveBeenCalled();
          });
        });
      });
    });
  });

  describe('onPrevious', () => {
    describe('when user navigates to previous step', () => {
      it('should call onPrevious with step data', async () => {
        const user = userEvent.setup();
        const onPrevious = vi.fn(() => true);

        renderCreate({ onPrevious });

        await waitForComponentToLoad();

        // Select a strategy
        const strategyCards = await waitForStrategyButtons();
        const firstStrategyButton = strategyCards[0];
        expect(firstStrategyButton).toBeDefined();
        await user.click(firstStrategyButton!);

        await waitFor(() => {
          expect(screen.getByRole('button', { name: /previousbuttonlabel/i })).toBeInTheDocument();
        });

        const previousButton = screen.getByRole('button', {
          name: /previousbuttonlabel/i,
        });
        await user.click(previousButton);

        await waitFor(() => {
          expect(onPrevious).toHaveBeenCalled();
        });
      });
    });
  });

  describe('wizard flow', () => {
    describe('when user completes all steps', () => {
      it('should navigate through provider selection, details, and configuration', async () => {
        const user = userEvent.setup();
        const mockCreateAction = createMockCreateAction();

        renderCreate({ createAction: mockCreateAction });

        await waitForComponentToLoad();

        // Step 1: Provider selection
        expect(screen.getByText(/steps.one/i)).toBeInTheDocument();

        const strategyCards = await waitForStrategyButtons();
        const firstStrategyButton = strategyCards[0];
        expect(firstStrategyButton).toBeDefined();
        await user.click(firstStrategyButton!);

        await waitFor(() => {
          expect(screen.getByRole('button', { name: /nextbuttonlabel/i })).toBeInTheDocument();
        });

        // Fill provider details
        const nameInput = screen.getByRole('textbox', {
          name: /fields\.name\.label/i,
        });
        await user.type(nameInput, 'test-provider');
        const displayName = screen.getByRole('textbox', {
          name: /fields\.display_name\.label/i,
        });
        await user.type(displayName, 'test-provider-label');

        const providerNextButton = screen.getByRole('button', { name: /nextbuttonlabel/i });
        await user.click(providerNextButton);

        // Configure provider (assuming at least one configurable field)
        const adfsMetadataUrl = screen.getByRole('textbox', {
          name: /fields\.adfs\.meta_data_url\.label/i,
        });
        await user.type(adfsMetadataUrl, 'https://example.com/metadata');

        const adfsMetadataLocationUrl = screen.getByRole('textbox', {
          name: /fields\.adfs\.meta_data_location_url\.label/i,
        });
        await user.type(adfsMetadataLocationUrl, 'https://example.com/location');

        // Complete the wizard
        const completeButton = screen.getByRole('button', { name: /completebuttonlabel/i });
        await user.click(completeButton);

        // Verify that the create API was called
        await waitFor(() => {
          expect(
            mockCoreClient.getMyOrganizationApiClient().organization.identityProviders.create,
          ).toHaveBeenCalled();
        });
      });
    });
  });

  describe('showSignRequest', () => {
    const goToSamlpConfigureStep = async () => {
      const user = userEvent.setup();

      await waitForComponentToLoad();
      const strategyButtons = Array.from(await waitForStrategyButtons());
      const samlpButton = strategyButtons.find((button) => /saml/i.test(button.textContent ?? ''));
      await user.click(samlpButton!);

      await user.type(
        screen.getByRole('textbox', { name: /fields\.name\.label/i }),
        'test-saml-provider',
      );
      await user.type(
        screen.getByRole('textbox', { name: /fields\.display_name\.label/i }),
        'Test SAML Provider',
      );
      await user.click(screen.getByRole('button', { name: /nextbuttonlabel/i }));

      await user.click(
        await screen.findByRole('button', { name: /fields\.samlp\.advanced_settings\.title/i }),
      );
    };

    describe('when not set', () => {
      it('should show the SAML sign request option', async () => {
        renderCreate();

        await goToSamlpConfigureStep();

        expect(
          screen.getByText('fields.samlp.advanced_settings.sign_request.label'),
        ).toBeInTheDocument();
      });
    });

    describe('when false', () => {
      it('should hide the SAML sign request option and keep request binding', async () => {
        renderCreate({ showSignRequest: false });

        await goToSamlpConfigureStep();

        expect(
          screen.queryByText('fields.samlp.advanced_settings.sign_request.label'),
        ).not.toBeInTheDocument();
        expect(
          screen.getByText('fields.samlp.advanced_settings.request_protocol_binding.label'),
        ).toBeInTheDocument();
      });
    });

    describe('when false on the composable SsoProviderCreateView', () => {
      it('should hide the SAML sign request option', async () => {
        const createAction = createMockCreateAction();
        function ComposedSsoProviderCreate() {
          const ssoProviderCreate = useSsoProviderCreate({ createAction });
          return (
            <SsoProviderCreateView
              {...ssoProviderCreate}
              {...ssoProviderCreate.formData}
              showSignRequest={false}
            />
          );
        }
        renderWithProviders(<ComposedSsoProviderCreate />, { queryClient });

        await goToSamlpConfigureStep();

        expect(
          screen.queryByText('fields.samlp.advanced_settings.sign_request.label'),
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('header rendering', () => {
    describe('when component loads', () => {
      it('should render header with title', async () => {
        renderCreate();

        await waitForComponentToLoad();

        expect(screen.getByText(/header.title/i)).toBeInTheDocument();
      });

      it('should display step indicators', async () => {
        renderCreate();

        await waitForComponentToLoad();

        expect(screen.getByText(/steps.one/i)).toBeInTheDocument();
      });
    });
  });

  describe('strategy selection', () => {
    describe('when strategies are available', () => {
      it('should display available strategy options', async () => {
        renderCreate();

        await waitForComponentToLoad();

        const strategyButtons = await waitForStrategyButtons();
        expect(strategyButtons.length).toBeGreaterThan(0);
      });
    });
  });

  describe('form validation', () => {
    describe('when provider name is empty', () => {
      it('should show validation when trying to proceed without name', async () => {
        const user = userEvent.setup();

        renderCreate();

        await waitForComponentToLoad();

        const strategyCards = await waitForStrategyButtons();
        const firstStrategyButton = strategyCards[0];
        expect(firstStrategyButton).toBeDefined();
        await user.click(firstStrategyButton!);

        await waitFor(() => {
          expect(screen.getByRole('button', { name: /nextbuttonlabel/i })).toBeInTheDocument();
        });

        // Try to click next without filling name
        const nextButton = screen.getByRole('button', { name: /nextbuttonlabel/i });
        await user.click(nextButton);

        // Should still show name input (not proceed without name)
        expect(
          screen.getByRole('textbox', {
            name: /fields\.name\.label/i,
          }),
        ).toBeInTheDocument();
      });
    });
  });

  describe('step state across re-renders', () => {
    it('keeps typed provider details when the container re-renders', async () => {
      const user = userEvent.setup();

      const { customMessages: _cm, styling: _st, ...props } = createMockSsoProviderCreateProps();

      let rerenderContainer: () => void = () => undefined;
      function Container() {
        const [, setTick] = React.useState(0);
        rerenderContainer = () => setTick((tick) => tick + 1);
        return <SsoProviderCreate {...props} />;
      }

      renderWithProviders(<Container />, { queryClient });

      await waitForComponentToLoad();
      const strategyButtons = await waitForStrategyButtons();
      await user.click(strategyButtons[0]!);

      const nameInput = await screen.findByRole('textbox', { name: /fields\.name\.label/i });
      await user.type(nameInput, 'e2e-provider-name');
      expect(nameInput).toHaveValue('e2e-provider-name');

      await act(async () => {
        rerenderContainer();
      });

      expect(screen.getByRole('textbox', { name: /fields\.name\.label/i })).toHaveValue(
        'e2e-provider-name',
      );
    });
  });
});
