/**
 * Guided provisioning setup shown by `SsoProviderEdit` from the Provisioning tab.
 * @module sso-provisioning-guided-setup
 * @internal
 */

import {
  getStrategyUserAttributes,
  toProvisioningAttributeMappings,
  type GetIdpConfigurationResponseContent,
  type IdpKnownResponse,
  type GetIdPProvisioningConfigResponseContent,
  type IdpStrategy,
  type SsoGuidedSetupMessages,
} from '@auth0/universal-components-core';
import * as React from 'react';

import { PROVISIONING_INSTRUCTION_RENDERERS } from '@/components/auth0/my-organization/shared/idp-management/sso-guided-setup/instruction-provisioning-components';
import { SsoGuidedSetup } from '@/components/auth0/my-organization/shared/idp-management/sso-guided-setup/sso-guided-setup';
import { ProvisioningManageToken } from '@/components/auth0/my-organization/shared/idp-management/sso-provider-edit/sso-provisioning/provisioning-manage-token';
import type { ProvisioningManageTokenProps } from '@/types/my-organization/idp-management/sso-provisioning/provisioning-manage-token-types';
import type { SsoProvisioningTabProps } from '@/types/my-organization/idp-management/sso-provisioning/sso-provisioning-tab-types';

export interface SsoProvisioningGuidedSetupProps
  extends Omit<ProvisioningManageTokenProps, 'customMessages'> {
  provider: IdpKnownResponse;
  provisioningConfig: GetIdPProvisioningConfigResponseContent | null;
  idpConfig?: GetIdpConfigurationResponseContent | null;
  organizationDisplayName?: string;
  hideLifecycleWarnings?: boolean;
  isProvisioningUpdating?: boolean;
  onCreateProvisioning: SsoProvisioningTabProps['onCreateProvisioning'];
  onFetchProvisioning: SsoProvisioningTabProps['onFetchProvisioning'];
  onComplete: (config: GetIdPProvisioningConfigResponseContent) => void;
  onCancel: () => void;
  customMessages?: Partial<SsoGuidedSetupMessages>;
  manageTokenMessages?: ProvisioningManageTokenProps['customMessages'];
  className?: string;
}

/**
 * The strategy's provisioning instructions with the SCIM endpoint, the bearer token manager and
 * the attribute mappings. The provisioning configuration is created only at Generate Token or the
 * final button.
 * @param props - {@link SsoProvisioningGuidedSetupProps}
 * @returns JSX element
 */
export function SsoProvisioningGuidedSetup({
  provider,
  provisioningConfig,
  idpConfig,
  organizationDisplayName,
  hideLifecycleWarnings,
  isProvisioningUpdating = false,
  onCreateProvisioning,
  onFetchProvisioning,
  onComplete,
  onCancel,
  customMessages,
  manageTokenMessages,
  className,
  isScimTokensLoading,
  isScimTokenCreating,
  isScimTokenDeleting,
  onListScimTokens,
  onCreateScimToken,
  onDeleteScimToken,
  scimTokenConfig,
  permissions,
  readOnly,
  styling,
}: SsoProvisioningGuidedSetupProps) {
  const strategy = provider.strategy as IdpStrategy;

  const attributeMappings = React.useMemo(() => {
    const userAttributes = getStrategyUserAttributes(idpConfig, strategy);
    const configured = userAttributes ? toProvisioningAttributeMappings(userAttributes) : [];
    return configured.length > 0 ? configured : (provisioningConfig?.attributes ?? null);
  }, [idpConfig, strategy, provisioningConfig?.attributes]);

  const configRef = React.useRef(provisioningConfig);
  configRef.current = provisioningConfig ?? configRef.current;
  const pendingCreate =
    React.useRef<Promise<GetIdPProvisioningConfigResponseContent | null> | null>(null);

  const ensureProvisioning = React.useCallback(async () => {
    if (configRef.current) return configRef.current;
    pendingCreate.current ??= onCreateProvisioning({ guided: true })
      .then(() => onFetchProvisioning())
      .catch(() => null)
      .finally(() => {
        pendingCreate.current = null;
      });
    const config = await pendingCreate.current;
    if (config) configRef.current = config;
    return config;
  }, [onCreateProvisioning, onFetchProvisioning]);

  const listScimTokens = React.useCallback(
    () => (configRef.current ? onListScimTokens() : Promise.resolve(null)),
    [onListScimTokens],
  );

  const createScimToken = React.useCallback<ProvisioningManageTokenProps['onCreateScimToken']>(
    async (data) => ((await ensureProvisioning()) ? onCreateScimToken(data) : undefined),
    [ensureProvisioning, onCreateScimToken],
  );

  const isCompleting = React.useRef(false);
  const handleComplete = async () => {
    if (isCompleting.current) return;
    isCompleting.current = true;
    try {
      const config = await ensureProvisioning();
      if (config) onComplete(config);
    } finally {
      isCompleting.current = false;
    }
  };

  const slots = React.useMemo(
    () => ({
      bearerToken: (
        <ProvisioningManageToken
          isScimTokensLoading={isScimTokensLoading}
          isScimTokenCreating={isScimTokenCreating || isProvisioningUpdating}
          isScimTokenDeleting={isScimTokenDeleting}
          onListScimTokens={listScimTokens}
          onCreateScimToken={createScimToken}
          onDeleteScimToken={onDeleteScimToken}
          scimTokenConfig={scimTokenConfig}
          permissions={permissions}
          readOnly={readOnly}
          customMessages={manageTokenMessages}
          styling={styling}
        />
      ),
    }),
    [
      isScimTokensLoading,
      isScimTokenCreating,
      isProvisioningUpdating,
      isScimTokenDeleting,
      listScimTokens,
      createScimToken,
      onDeleteScimToken,
      scimTokenConfig,
      permissions,
      readOnly,
      manageTokenMessages,
      styling,
    ],
  );

  return (
    <SsoGuidedSetup
      strategy={strategy}
      kind="provisioning"
      connectionName={provider.name ?? undefined}
      organizationDisplayName={organizationDisplayName}
      hideLifecycleWarnings={hideLifecycleWarnings}
      provider={provider}
      attributeMappings={attributeMappings}
      entryContext={{ groupProvisioningEnabled: false }}
      slots={slots}
      renderers={PROVISIONING_INSTRUCTION_RENDERERS}
      enabled={permissions.canReadConfiguration}
      isSubmitting={isProvisioningUpdating}
      completeLabel={provisioningConfig ? 'done' : 'create_provisioning'}
      onComplete={handleComplete}
      onCancel={onCancel}
      customMessages={customMessages}
      className={className}
    />
  );
}
