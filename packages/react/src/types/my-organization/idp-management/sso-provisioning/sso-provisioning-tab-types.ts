/**
 * SSO provisioning tab types.
 * @module sso-provisioning-tab-types
 */

import type {
  SharedComponentProps,
  SsoProvisioningTabMessages,
  SsoGuidedSetupMessages,
  IdpKnownResponse,
  CreateIdpProvisioningScimTokenRequestContent,
  ListIdpProvisioningScimTokensResponseContent,
  CreateIdpProvisioningScimTokenResponseContent,
  SsoProvisioningDetailsMessages,
  GetIdPProvisioningConfigResponseContent,
  SsoProvisioningDeleteMessages,
  ComponentAction,
  CreateIdPProvisioningConfigResponseContent,
  DirectoryProvisioningConfig,
  IdpManagementPermissions,
  IdpScimTokenConfig,
} from '@auth0/universal-components-core';

import type { SsoProvisioningGoogleSyncPanelClasses } from '@/types/my-organization/idp-management/sso-provisioning/google-workspace-provisioning-types';
import type { ProvisioningManageTokenClasses } from '@/types/my-organization/idp-management/sso-provisioning/provisioning-manage-token-types';

/** SSO provisioning tab edit action props. */
export interface SsoProvisioningTabEditProps {
  createAction?: ComponentAction<
    IdpKnownResponse,
    CreateIdPProvisioningConfigResponseContent | DirectoryProvisioningConfig
  >;
  /** Guided setup only: `onAfter` runs right after it creates the configuration, at Generate Token or the final button. */
  createGuidedSetupAction?: Pick<
    ComponentAction<
      IdpKnownResponse,
      CreateIdPProvisioningConfigResponseContent | DirectoryProvisioningConfig
    >,
    'onAfter'
  >;
  /** Guided setup only: `onAfter` runs on its final button, with the configuration. */
  completeGuidedSetupAction?: Pick<
    ComponentAction<IdpKnownResponse, GetIdPProvisioningConfigResponseContent>,
    'onAfter'
  >;
  deleteAction?: ComponentAction<IdpKnownResponse, void>;
  createScimTokenAction?: ComponentAction<
    IdpKnownResponse,
    CreateIdpProvisioningScimTokenResponseContent
  >;
  deleteScimTokenAction?: ComponentAction<IdpKnownResponse, void>;
  guidedSetup?: SsoProvisioningGuidedSetup;
}

/** Options for turning provisioning on. */
export interface CreateProvisioningOptions {
  guided?: boolean;
}

/** Guided provisioning setup options for `SsoProviderEdit`. */
export interface SsoProvisioningGuidedSetup {
  hideLifecycleWarnings?: boolean;
}

/** CSS classes for SsoProvisioningTab. */
export interface SsoProvisioningTabClasses
  extends ProvisioningManageTokenClasses,
    SsoProvisioningGoogleSyncPanelClasses {
  'SsoProvisioningTab-root'?: string;
  'SsoProvisioningTab-guidedSetupButton'?: string;
  'SsoProvisioningDetails-root'?: string;
  'SsoProvisioning-attributeMapping'?: string;
  'SsoProvisioningDetails-formActions'?: string;
  'SsoProviderAttributeSyncAlert-root'?: string;
  'SsoProviderAttributeSyncAlert-dialogContent'?: string;
}

/** Props for SsoProvisioningTab component. */
export interface SsoProvisioningTabProps
  extends SharedComponentProps<SsoProvisioningTabMessages, SsoProvisioningTabClasses> {
  provider: IdpKnownResponse;
  permissions: IdpManagementPermissions;
  provisioningConfig: GetIdPProvisioningConfigResponseContent | null;
  isProvisioningLoading: boolean;
  isProvisioningUpdating: boolean;
  isProvisioningDeleting: boolean;
  isScimTokensLoading: boolean;
  isScimTokenCreating: boolean;
  isScimTokenDeleting: boolean;
  hideAttributeMappings?: boolean;
  onCreateProvisioning: (options?: CreateProvisioningOptions) => Promise<void>;
  onDeleteProvisioning: () => Promise<void>;
  onFetchProvisioning: () => Promise<GetIdPProvisioningConfigResponseContent | null>;
  scimTokenConfig?: IdpScimTokenConfig;
  onListScimTokens: () => Promise<ListIdpProvisioningScimTokensResponseContent | null>;
  onCreateScimToken: (
    data: CreateIdpProvisioningScimTokenRequestContent,
  ) => Promise<CreateIdpProvisioningScimTokenResponseContent | undefined>;
  onDeleteScimToken: (idpScimTokenId: string) => Promise<void>;
  hasProvisioningAttributeSyncWarning?: boolean;
  onAttributeSync?: () => void | Promise<void>;
  isSyncingAttributes?: boolean;
  onStartGuidedSetup?: () => void;
  hideGuidedSetupLifecycleWarnings?: boolean;
  organizationDisplayName?: string;
  guidedSetupMessages?: Partial<SsoGuidedSetupMessages>;
  focusGuidedSetupButton?: boolean;
}

export interface SsoProvisioningTabSchemas {}

export interface SsoProvisioningDetailsClasses extends ProvisioningManageTokenClasses {
  'SsoProvisioningDetails-root'?: string;
  'SsoProvisioningDetails-formActions'?: string;
  'SsoProvisioning-attributeMapping'?: string;
}

export interface SsoProvisioningDeleteModalProps
  extends SharedComponentProps<SsoProvisioningDeleteMessages> {
  open: boolean;
  isLoading: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export interface SsoProvisioningDetailsProps
  extends SharedComponentProps<
    SsoProvisioningDetailsMessages,
    SsoProvisioningDetailsClasses,
    SsoProvisioningTabSchemas
  > {
  permissions: IdpManagementPermissions;
  readOnly?: boolean;
  provider: IdpKnownResponse;
  provisioningConfig: GetIdPProvisioningConfigResponseContent | null;
  isScimTokensLoading: boolean;
  isScimTokenCreating: boolean;
  isScimTokenDeleting: boolean;
  hideAttributeMappings?: boolean;
  onListScimTokens: () => Promise<ListIdpProvisioningScimTokensResponseContent | null>;
  onCreateScimToken: (
    data: CreateIdpProvisioningScimTokenRequestContent,
  ) => Promise<CreateIdpProvisioningScimTokenResponseContent | undefined>;
  onDeleteScimToken: (idpScimTokenId: string) => Promise<void>;
  scimTokenConfig?: IdpScimTokenConfig;
}
