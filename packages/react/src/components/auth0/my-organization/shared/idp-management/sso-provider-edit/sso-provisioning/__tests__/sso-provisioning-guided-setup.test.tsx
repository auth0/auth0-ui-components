import type { IdpKnownResponse } from '@auth0/universal-components-core';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SsoProvisioningGuidedSetup } from '@/components/auth0/my-organization/shared/idp-management/sso-provider-edit/sso-provisioning/sso-provisioning-guided-setup';
import { createMockCoreClient } from '@/tests/utils/__mocks__/core/core-client.mocks';
import { ALL_IDP_PERMISSIONS } from '@/tests/utils/__mocks__/permissions/permission.mocks';
import { renderWithProviders } from '@/tests/utils/test-provider';

const PROVIDER = {
  id: 'con_123',
  name: 'my-okta',
  strategy: 'okta',
  is_enabled: true,
  options: {},
} as unknown as IdpKnownResponse;

const SCIM_NAMESPACE = 'urn:ietf:params:scim:schemas:core:2.0:User';

const IDP_CONFIG = {
  organization: {},
  strategies: {
    okta: {
      enabled_features: ['provisioning'],
      provisioning_methods: ['scim'],
      user_attributes: {
        email: {
          label: 'Email',
          is_required: true,
          provisioning_field: 'emails[primary eq true].value',
        },
      },
    },
  },
} as unknown as React.ComponentProps<typeof SsoProvisioningGuidedSetup>['idpConfig'];

type SetupProps = React.ComponentProps<typeof SsoProvisioningGuidedSetup>;

const CONFIG = {
  strategy: 'okta',
  attributes: [],
} as unknown as NonNullable<SetupProps['provisioningConfig']>;

const mockListScimTokens = vi.fn(async () => ({ scim_tokens: [] }));

const renderSetup = (
  props: Partial<React.ComponentProps<typeof SsoProvisioningGuidedSetup>> = {},
  options?: Parameters<typeof renderWithProviders>[1],
) =>
  renderWithProviders(
    <SsoProvisioningGuidedSetup
      provider={PROVIDER}
      provisioningConfig={CONFIG}
      idpConfig={IDP_CONFIG}
      onCreateProvisioning={vi.fn()}
      onFetchProvisioning={vi.fn()}
      onComplete={vi.fn()}
      onCancel={vi.fn()}
      isScimTokensLoading={false}
      isScimTokenCreating={false}
      isScimTokenDeleting={false}
      onListScimTokens={mockListScimTokens}
      onCreateScimToken={vi.fn()}
      onDeleteScimToken={vi.fn()}
      permissions={ALL_IDP_PERMISSIONS}
      {...props}
    />,
    options,
  );

const pageTitle = () => document.querySelector('[data-slot="sso-guided-setup-page-title"]');
const next = () => screen.getByRole('button', { name: /^next$/ });

describe('SsoProvisioningGuidedSetup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the provisioning pages without the group page', async () => {
    renderSetup();

    await waitFor(() => expect(pageTitle()).toHaveTextContent('Add SCIM Template App'));
    ['Configure SCIM', 'SCIM Mapping'].forEach((title) =>
      expect(screen.getAllByText(title).length).toBeGreaterThan(0),
    );
    expect(screen.queryByText('Sync Groups')).not.toBeInTheDocument();
  });

  it('shows the SCIM endpoint and the bearer token manager', async () => {
    renderSetup();
    await waitFor(() => expect(pageTitle()).toHaveTextContent('Add SCIM Template App'));

    await userEvent.click(next());

    expect(
      screen.getByDisplayValue('https://test-domain.auth0.com/scim/v2/connections/con_123/'),
    ).toBeInTheDocument();
    await waitFor(() => expect(mockListScimTokens).toHaveBeenCalled());
  });

  it('opens the token dialog with the Connection Profile limits', async () => {
    renderSetup({
      scimTokenConfig: {
        default_expiry: 3600,
        max_allowed_expiry: 7200,
        scopes: ['get:users'],
      } as React.ComponentProps<typeof SsoProvisioningGuidedSetup>['scimTokenConfig'],
    });
    await waitFor(() => expect(pageTitle()).toHaveTextContent('Add SCIM Template App'));
    await userEvent.click(next());

    await userEvent.click(await screen.findByRole('button', { name: /generate/i }));

    expect(await screen.findByRole('checkbox', { name: 'get:users' })).toBeChecked();
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(screen.queryByText('No expiration date')).not.toBeInTheDocument();
  });

  it('uses a placeholder domain in the SCIM endpoint when the domain is unknown', async () => {
    const coreClient = { ...createMockCoreClient(), getDomain: () => '' };
    renderSetup({}, { coreClient });
    await waitFor(() => expect(pageTitle()).toHaveTextContent('Add SCIM Template App'));

    await userEvent.click(next());

    expect(
      screen.getByDisplayValue('https://your_domain_placeholder/scim/v2/connections/con_123/'),
    ).toBeInTheDocument();
  });

  it('shows the namespace once and the configured mappings', async () => {
    renderSetup();
    await waitFor(() => expect(pageTitle()).toHaveTextContent('Add SCIM Template App'));

    await userEvent.click(next());
    await userEvent.click(next());

    expect(pageTitle()).toHaveTextContent('SCIM Mapping');
    expect(screen.getAllByDisplayValue(SCIM_NAMESPACE)).toHaveLength(1);
    expect(screen.getByDisplayValue('emails[primary eq true].value')).toBeInTheDocument();
  });

  it('uses the provisioning attributes when the configuration has no mappings', async () => {
    renderSetup({
      idpConfig: { organization: {}, strategies: {} } as typeof IDP_CONFIG,
      provisioningConfig: {
        strategy: 'okta',
        attributes: [
          {
            user_attribute: 'email',
            label: 'Email',
            is_required: true,
            is_extra: false,
            is_missing: false,
            provisioning_field: 'emails[work].value',
          },
        ],
      } as unknown as React.ComponentProps<typeof SsoProvisioningGuidedSetup>['provisioningConfig'],
    });
    await waitFor(() => expect(pageTitle()).toHaveTextContent('Add SCIM Template App'));

    await userEvent.click(next());
    await userEvent.click(next());

    expect(screen.getByDisplayValue('emails[work].value')).toBeInTheDocument();
  });

  it('uses the provisioning attributes when the configuration has no provisioning mappings', async () => {
    renderSetup({
      idpConfig: {
        organization: {},
        strategies: {
          okta: { user_attributes: { email: { label: 'Email', sso_field: ['email'] } } },
        },
      } as unknown as typeof IDP_CONFIG,
      provisioningConfig: {
        strategy: 'okta',
        attributes: [
          {
            user_attribute: 'email',
            label: 'Email',
            is_required: true,
            is_extra: false,
            is_missing: false,
            provisioning_field: 'emails[work].value',
          },
        ],
      } as unknown as React.ComponentProps<typeof SsoProvisioningGuidedSetup>['provisioningConfig'],
    });
    await waitFor(() => expect(pageTitle()).toHaveTextContent('Add SCIM Template App'));

    await userEvent.click(next());
    await userEvent.click(next());

    expect(screen.getByDisplayValue('emails[work].value')).toBeInTheDocument();
  });

  it('calls onComplete on Done', async () => {
    const onComplete = vi.fn();
    renderSetup({ onComplete });
    await waitFor(() => expect(pageTitle()).toHaveTextContent('Add SCIM Template App'));

    await userEvent.click(next());
    await userEvent.click(next());
    await userEvent.click(screen.getByRole('button', { name: /^done$/ }));

    await waitFor(() => expect(onComplete).toHaveBeenCalledWith(CONFIG));
  });

  describe('without a provisioning configuration', () => {
    const TOKEN = { token_id: 'tok_1', token: 'secret' } as unknown as Awaited<
      ReturnType<SetupProps['onCreateScimToken']>
    >;
    const button = (name: RegExp) => screen.getByRole('button', { name });

    const renderWithoutConfig = async (props: Partial<SetupProps> = {}, page = 1) => {
      const handlers = {
        onCreateProvisioning: vi.fn(async () => undefined),
        onFetchProvisioning: vi.fn(async () => CONFIG),
        onCreateScimToken: vi.fn(async () => TOKEN),
        onComplete: vi.fn(),
        onCancel: vi.fn(),
        ...props,
      };
      renderSetup({ provisioningConfig: null, ...handlers });
      await waitFor(() => expect(pageTitle()).toHaveTextContent('Add SCIM Template App'));
      for (let i = 0; i < page; i += 1) await userEvent.click(next());
      return handlers;
    };

    const generateToken = async () => {
      await userEvent.click(await screen.findByRole('button', { name: /generate/i }));
      await userEvent.click(await screen.findByRole('button', { name: /next_button_label/ }));
    };

    it('creates nothing and lists no tokens when opened', async () => {
      const { onCreateProvisioning } = await renderWithoutConfig();

      expect(mockListScimTokens).not.toHaveBeenCalled();
      expect(onCreateProvisioning).not.toHaveBeenCalled();
    });

    it('creates the configuration, then the token, at Generate Token', async () => {
      const calls: string[] = [];
      await renderWithoutConfig({
        onCreateProvisioning: vi.fn(async () => void calls.push('config')),
        onCreateScimToken: vi.fn(async () => (calls.push('token'), TOKEN)),
      });

      await generateToken();

      await waitFor(() => expect(calls).toEqual(['config', 'token']));
    });

    it('requests no token when creating the configuration is cancelled', async () => {
      const { onCreateScimToken, onCreateProvisioning } = await renderWithoutConfig({
        onFetchProvisioning: vi.fn(async () => null),
      });

      await generateToken();

      await waitFor(() => expect(onCreateProvisioning).toHaveBeenCalled());
      expect(onCreateScimToken).not.toHaveBeenCalled();
    });

    it('retries only the token when it fails after the configuration was created', async () => {
      const onCreateScimToken = vi.fn().mockRejectedValueOnce(new Error('failed'));
      const { onCreateProvisioning } = await renderWithoutConfig({ onCreateScimToken });
      await generateToken();

      await userEvent.click(button(/next_button_label/));

      await waitFor(() => expect(onCreateScimToken).toHaveBeenCalledTimes(2));
      expect(onCreateProvisioning).toHaveBeenCalledTimes(1);
    });

    it('offers Cancel and Create Provisioning Configuration on the last page', async () => {
      const { onCancel, onComplete, onCreateProvisioning } = await renderWithoutConfig({}, 2);

      await userEvent.click(button(/^cancel$/));
      expect(onCancel).toHaveBeenCalled();
      expect(onCreateProvisioning).not.toHaveBeenCalled();

      await userEvent.click(button(/^create_provisioning$/));
      await userEvent.click(button(/^create_provisioning$/));
      await waitFor(() => expect(onComplete).toHaveBeenCalledWith(CONFIG));
      expect(onCreateProvisioning).toHaveBeenCalledTimes(1);
    });

    it('stays on the last page when creating the configuration fails', async () => {
      const { onComplete } = await renderWithoutConfig(
        { onCreateProvisioning: vi.fn().mockRejectedValue(new Error('failed')) },
        2,
      );

      await userEvent.click(button(/^create_provisioning$/));

      await waitFor(() => expect(button(/^create_provisioning$/)).toBeEnabled());
      expect(onComplete).not.toHaveBeenCalled();
    });

    it('opens the token dialog without a render-phase update warning', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      await renderWithoutConfig();

      await userEvent.click(await screen.findByRole('button', { name: /generate/i }));

      await screen.findByRole('button', { name: /next_button_label/ });
      const messages = consoleError.mock.calls.map((args) => String(args[0]));
      consoleError.mockRestore();
      expect(messages.some((message) => message.includes('Cannot update a component'))).toBe(false);
    });
  });
});
