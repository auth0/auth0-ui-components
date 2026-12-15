/**
 * Unified entry point for Auth0 UI components, hooks & types.
 */

// Components
export {
  UserMFAManagement,
  UserMFAManagementView,
} from './components/auth0/my-account/user-mfa-management';
export {
  UserPasskeyManagement,
  UserPasskeyManagementView,
} from './components/auth0/my-account/user-passkey-management';
export {
  OrganizationTable,
  OrganizationTableView,
} from './components/auth0/my-account/organization-table';
export {
  OrganizationCreate,
  OrganizationCreateView,
} from './components/auth0/my-account/organization-create';
export {
  OrganizationSwitcher,
  OrganizationSwitcherView,
} from './components/auth0/my-account/organization-switcher';
export {
  SsoProviderEdit,
  SsoProviderEditView,
} from './components/auth0/my-organization/sso-provider-edit';
export {
  SsoProviderCreate,
  SsoProviderCreateView,
} from './components/auth0/my-organization/sso-provider-create';
export {
  SsoProviderTable,
  SsoProviderTableView,
} from './components/auth0/my-organization/sso-provider-table';
export { DomainTable, DomainTableView } from './components/auth0/my-organization/domain-table';
export {
  OrganizationMemberManagement,
  OrganizationMemberManagementView,
} from './components/auth0/my-organization/organization-member-management';
export {
  OrganizationMemberDetail,
  OrganizationMemberDetailView,
} from './components/auth0/my-organization/organization-member-detail';
export {
  OrganizationDetailsEdit,
  OrganizationDetailsEditView,
} from './components/auth0/my-organization/organization-details-edit';

// Providers
export { PermissionProvider } from './providers/permission-provider';

// MFA step-up for calls made outside the library's components
export {
  withMfaStepUp,
  MFA_STEP,
  type MfaBuiltInStepPath,
  type MfaCustomStep,
  type MfaFlowConfig,
  type MfaFlowFacts,
  type MfaStepUpMachine,
  type MfaStepUpSnapshot,
} from '@auth0/universal-components-core';

export { MFA_STATE } from './lib/constants/mfa-step-up-constants';

// MFA step-up view and machine, to show the dialog with mock data, as the docs do
export { MfaStepUpView } from './components/auth0/shared/gate-keeper/mfa-step-up/mfa-step-up-dialog';
export { createMfaStepUpMachine, type MfaApiClient } from '@auth0/universal-components-core';

// Shared hooks
export { useCoreClient, CoreClientContext } from './hooks/shared/use-core-client';
export { useTranslator } from './hooks/shared/use-translator';
export { useTheme } from './hooks/shared/use-theme';
export { useCoreClientInitialization } from './hooks/shared/use-core-client-initialization';
export { useErrorHandler } from './hooks/shared/use-error-handler';
export { usePermissions } from './hooks/shared/use-permissions';
export {
  useMfaStepUp,
  type UseMfaStepUpOptions,
  type UseMfaStepUpResult,
} from './hooks/shared/use-mfa-step-up';

// My Account hooks
export { useUserMFA } from './hooks/my-account/use-user-mfa';
export { useUserPasskey } from './hooks/my-account/use-user-passkey';
export { useOrganizationTable } from './hooks/my-account/use-organization-table';
export { useOrganizationCreate } from './hooks/my-account/use-organization-create';
export { useOrganizationSwitcher } from './hooks/my-account/use-organization-switcher';

// My Organization hooks
export { useConfig } from './hooks/my-organization/shared/services/use-config-service';
export { useIdpConfig } from './hooks/my-organization/shared/services/use-idp-config-service';
export { useOrganizationDelete } from './hooks/my-organization/use-organization-delete';
export { useOrganizationDetailsEdit } from './hooks/my-organization/use-organization-details-edit';
export { useDomainTable } from './hooks/my-organization/use-domain-table';
export { useProviderFormMode } from './hooks/my-organization/use-provider-form-mode';
export { useSsoDomainTab } from './hooks/my-organization/use-sso-domain-tab';
export { useSsoProviderCreate } from './hooks/my-organization/use-sso-provider-create';
export { useSsoProviderEdit } from './hooks/my-organization/use-sso-provider-edit';
export { useSsoProviderTable } from './hooks/my-organization/use-sso-provider-table';

// Member Management hooks
export { useOrganizationMemberManagement } from './hooks/my-organization/use-organization-member-management';
export { useOrganizationMemberDetail } from './hooks/my-organization/use-member-detail';

// Auth types
export * from './types/auth-types';
export * from './types/mfa-step-up-types';

// My Account types
export * from './types/my-account/user-mfa-management/user-mfa-management-types';
export * from './types/my-account/user-passkey-management/user-passkey-management-types';
export * from './types/my-account/organization-management/organization-table-types';
export * from './types/my-account/organization-management/organization-create-types';
export * from './types/my-account/organization-management/organization-switcher-types';

// My Organization types
export * from './types/my-organization/config/config-types';
export * from './types/my-organization/config/config-idp-types';
export * from './types/my-organization/domain-management/domain-configure-types';
export * from './types/my-organization/domain-management/domain-create-types';
export * from './types/my-organization/domain-management/domain-delete-types';
export * from './types/my-organization/domain-management/domain-table-types';
export * from './types/my-organization/domain-management/domain-verify-types';
export * from './types/my-organization/idp-management/sso-domain/sso-domain-tab-types';
export * from './types/my-organization/idp-management/sso-provider/sso-provider-create-types';
export * from './types/my-organization/idp-management/sso-provider/sso-provider-delete-types';
export * from './types/my-organization/idp-management/sso-provider/sso-provider-edit-types';
export * from './types/my-organization/idp-management/sso-provider/sso-provider-tab-types';
export * from './types/my-organization/idp-management/sso-provider/sso-provider-table-types';
export * from './types/my-organization/idp-management/sso-provisioning/provisioning-manage-token-types';
export * from './types/my-organization/idp-management/sso-provisioning/provisioning-token-types';
export * from './types/my-organization/idp-management/sso-provisioning/sso-provisioning-tab-types';
export * from './types/my-organization/organization-management/organization-delete-types';
export * from './types/my-organization/organization-management/organization-details-edit-types';
export * from './types/my-organization/organization-management/organization-details-types';
export * from './types/my-organization/member-management/organization-invitation-table-types';
export * from './types/my-organization/member-management/organization-member-management-types';
export * from './types/my-organization/member-management/organization-member-detail-types';
export * from './types/my-organization/member-management/organization-member-table-types';
export * from './types/permissions/permissions-types';
