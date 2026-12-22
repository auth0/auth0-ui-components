/**
 * SSO provider create types.
 * @module sso-provider-create-types
 */

import type {
  IdpManagementPermissions,
  SharedComponentProps,
  ProviderSelectMessages,
  ProviderDetailsMessages,
  IdpStrategy,
  ProviderSelectionFormValues,
  IdpKnownResponse,
  ProviderConfigureMessages,
  ProviderConfigureFieldsMessages,
  SsoProviderCreateMessages,
  ProviderDetailsFormValues,
  ProviderConfigureFormValues,
  SsoProviderFormValues,
  SsoProviderSchema,
  ComponentAction,
  BackButton,
  CreateIdentityProviderRequestContentPrivate,
  Domain,
  GetIdpConfigurationResponseContent,
  SamlpConfigureFormValues,
  AdfsConfigureFormValues,
  PingFederateConfigureFormValues,
  OktaConfigureFormValues,
  OidcConfigureFormValues,
  WaadConfigureFormValues,
  GoogleAppsConfigureFormValues,
} from '@auth0/universal-components-core';
import type { LucideIcon } from 'lucide-react';
import type React from 'react';
import type { UseFormReturn } from 'react-hook-form';

import type { ProviderConfigureFormHandle } from '@/components/auth0/my-organization/shared/idp-management/sso-provider-create/provider-configure/provider-configure-fields';
import type { ProviderDomainsMode } from '@/lib/constants/my-organization/domain-management/domain-management-constants';
import type { StrategyConfigureFormHandle } from '@/types/my-organization/idp-management/sso-provider/sso-provider-shared-types';
import type { CrossAppAccessSectionProps } from '@/types/my-organization/idp-management/sso-provider/sso-provider-tab-types';

export interface ProviderConfigureHandle {
  validate: () => Promise<boolean>;
  getData: () => ProviderConfigureFormValues;
  getValues: () => ProviderConfigureFormValues;
}

export interface ProviderDetailsDomainsProps {
  mode: ProviderDomainsMode;
  options: Domain[];
  isLoading: boolean;
  isError: boolean;
  canList: boolean;
}

export interface ProviderDetailsFormHandle {
  validate: () => Promise<boolean>;
  getData: () => ProviderDetailsFormValues;
  isDirty: () => boolean;
  reset: (data?: ProviderDetailsFormValues) => void;
}

/** Form mode for provider configuration. */
export type FormMode = 'create' | 'edit';

/** CSS classes for SsoProviderCreate. */
export interface SsoProviderCreateClasses {
  'SsoProviderCreate-header'?: string;
  'SsoProviderCreate-wizard'?: string;
  'SsoProviderCreate-guidedSetup'?: string;
  'SsoProviderCreate-guidedSetupButton'?: string;
  'SsoProviderCreate-changeProviderButton'?: string;
  'ProviderSelect-root'?: string;
  'ProviderDetails-root'?: string;
  'ProviderConfigure-root'?: string;
  'ProviderConfigure-ThirdPartyAccess'?: string;
  'ProviderConfigure-CrossAppAccess'?: string;
}

/** Props for ProviderSelect component. */
export interface ProviderSelectProps
  extends SharedComponentProps<ProviderSelectMessages, SsoProviderCreateClasses> {
  isLoading: boolean;
  strategyList: IdpStrategy[];
  onClickStrategy: (strategy: IdpStrategy) => void;
  selectedStrategy?: IdpStrategy | null;
  form?: UseFormReturn<ProviderSelectionFormValues>;
  className?: string;
}

/** Props for ProviderDetails component. */
export interface ProviderDetailsProps
  extends SharedComponentProps<ProviderDetailsMessages, SsoProviderCreateClasses> {
  initialData?: Partial<ProviderDetailsFormValues>;
  className?: string;
  hideHeader?: boolean;
  mode: 'edit' | 'create';
  domains?: ProviderDetailsDomainsProps | null;
  onFormDirty?: (isDirty: boolean) => void;
}

export interface UseProviderDetailsFormOptions {
  initialData?: ProviderDetailsProps['initialData'];
  domains?: ProviderDetailsDomainsProps | null;
  customMessages?: ProviderDetailsProps['customMessages'];
}

export interface UseProviderDetailsFormReturn {
  form: UseFormReturn<ProviderDetailsFormValues>;
  domainNames: string[];
  isDomainsRequired: boolean;
  showNoVerifiedDomainsAlert: boolean;
  getData: () => ProviderDetailsFormValues;
}

/** Props for ProviderConfigure component. */
export interface ProviderConfigureProps
  extends SharedComponentProps<ProviderConfigureMessages, SsoProviderCreateClasses> {
  className?: string;
  isLoading: boolean;
  strategy: IdpStrategy;
  initialData?: Partial<ProviderConfigureFormValues>;
  idpConfig: GetIdpConfigurationResponseContent | null;
  connectionName?: string;
  connectionNamePrefix?: string;
  showSignRequest?: boolean;
  showThirdPartyAccess?: boolean;
  isThirdPartyAccessReadOnly?: boolean;
  showCrossAppAccess?: boolean;
  isCrossAppAccessReadOnly?: boolean;
  crossAppAccessDefaultValue?: CrossAppAccessStatus;
  isOrganizationBlocked?: boolean;
  resolveSamlMetadata?: (params: { connectionName: string }) => { entityId: string };
  guidedSetupAction?: {
    onClick: () => void;
    className?: string;
    disabled?: boolean;
    tooltip?: string;
  };
}

export interface ProviderConfigureFieldsProps
  extends SharedComponentProps<ProviderConfigureFieldsMessages, SsoProviderCreateClasses> {
  strategy: IdpStrategy;
  initialData?: Partial<ProviderConfigureFormValues>;
  className?: string;
  onFormDirty?: (isDirty: boolean) => void;
  idpConfig: GetIdpConfigurationResponseContent | null;
  connectionName?: string;
  connectionNamePrefix?: string;
  mode?: FormMode;
  /** Locks the login button and auto-membership fields; defaults to `readOnly`. */
  isLoginSettingsReadOnly?: boolean;
  /** Show the SAML "Sign request" option; hiding it keeps the existing value. Defaults to `true`. */
  showSignRequest?: boolean;
  /** @deprecated No longer used; SAML and ADFS forms always show the connection source as radio buttons. */
  connectionSourceSelector?: 'radio' | 'tabs';
  showServiceProviderFields?: boolean;
  showThirdPartyAccess?: boolean;
  isThirdPartyAccessReadOnly?: boolean;
  showCrossAppAccess?: boolean;
  isCrossAppAccessReadOnly?: boolean;
  crossAppAccessDefaultValue?: CrossAppAccessStatus;
  isOrganizationBlocked?: boolean;
  /** Optional resolver for SAML Service Provider metadata. */
  resolveSamlMetadata?: (params: { connectionName: string }) => { entityId: string };
}

export type SamlpConfigureFormHandle = StrategyConfigureFormHandle<SamlpConfigureFormValues>;

export type SamlpConfigureFormProps = Omit<ProviderConfigureFieldsProps, 'strategy'>;

export type AdfsConfigureFormHandle = StrategyConfigureFormHandle<AdfsConfigureFormValues>;

export type AdfsConfigureFormProps = Omit<ProviderConfigureFieldsProps, 'strategy'>;

export type PingFederateConfigureFormHandle =
  StrategyConfigureFormHandle<PingFederateConfigureFormValues>;

export type PingFederateConfigureFormProps = Omit<ProviderConfigureFieldsProps, 'strategy'>;

export type OktaConfigureFormHandle = StrategyConfigureFormHandle<OktaConfigureFormValues>;

export type OktaConfigureFormProps = Omit<ProviderConfigureFieldsProps, 'strategy'>;

export type OidcConfigureFormHandle = StrategyConfigureFormHandle<OidcConfigureFormValues>;

export type OidcConfigureFormProps = Omit<ProviderConfigureFieldsProps, 'strategy'>;

export type WaadConfigureFormHandle = StrategyConfigureFormHandle<WaadConfigureFormValues>;

export type WaadConfigureFormProps = Omit<ProviderConfigureFieldsProps, 'strategy'>;

export type GoogleAppsConfigureFormHandle =
  StrategyConfigureFormHandle<GoogleAppsConfigureFormValues>;

export type GoogleAppsConfigureFormProps = Omit<ProviderConfigureFieldsProps, 'strategy'>;

/** Cross App Access status of a connection. */
export type CrossAppAccessStatus = 'enabled' | 'disabled';

/** Existing provider values used to seed the connection-level access fields. */
export interface ConnectionAccessInitialData {
  use_for_third_party_client_access?: boolean;
  cross_app_access_resource_app?: { status: CrossAppAccessStatus };
}

/** Default form values for the connection-level access fields. */
export interface ConnectionAccessDefaults {
  use_for_third_party_client_access: boolean;
  cross_app_access_resource_app?: { status: CrossAppAccessStatus };
}

/** Form values read and written by the connection-level access fields. */
export interface ConnectionAccessFormValues extends ConnectionAccessDefaults {
  discovery_url?: string;
}

/** Props for ConnectionAccessFields component. */
export interface ConnectionAccessFieldsProps
  extends Pick<
    ProviderConfigureFieldsProps,
    | 'strategy'
    | 'showThirdPartyAccess'
    | 'isThirdPartyAccessReadOnly'
    | 'showCrossAppAccess'
    | 'isCrossAppAccessReadOnly'
    | 'isOrganizationBlocked'
  > {
  readOnly?: boolean;
  classes?: Pick<
    SsoProviderCreateClasses,
    'ProviderConfigure-ThirdPartyAccess' | 'ProviderConfigure-CrossAppAccess'
  >;
}

export type SamlCrossAppAccessProps = Omit<
  CrossAppAccessSectionProps,
  'strategy' | 'discoveryUrl' | 'onDiscoveryUrlChange' | 'discoveryUrlError'
>;

export interface SsoProviderCreateBackButton extends Omit<BackButton, 'onClick'> {
  icon?: LucideIcon;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export interface SsoProviderCreateGuidedSetup {
  hideLifecycleWarnings?: boolean;
}

export type SsoProviderCreateGuidedSetupAction = Pick<
  ComponentAction<CreateIdentityProviderRequestContentPrivate, IdpKnownResponse>,
  'onAfter'
>;

export interface SsoProviderCreateGuidedSetupState {
  isAvailable: boolean;
  isActive: boolean;
  provider: IdpKnownResponse | null;
  organizationDisplayName?: string;
  hideLifecycleWarnings?: boolean;
  configureRef: React.RefObject<ProviderConfigureFormHandle | null>;
  start: () => void;
  exit: () => void;
  saveConfigure: () => void;
  validate: () => Promise<boolean>;
  create: () => Promise<boolean>;
  complete: () => void;
}

export interface SsoProviderCreateProps
  extends SharedComponentProps<
    SsoProviderCreateMessages,
    SsoProviderCreateClasses,
    SsoProviderSchema
  > {
  createAction: ComponentAction<CreateIdentityProviderRequestContentPrivate, IdpKnownResponse>;
  backButton?: SsoProviderCreateBackButton;
  onPrevious?: (stepId: string, values: Partial<SsoProviderFormValues>) => boolean;
  onNext?: (stepId: string, values: Partial<SsoProviderFormValues>) => boolean;
  connectionNamePrefix?: string;
  showSignRequest?: boolean;
  resolveSamlMetadata?: (params: { connectionName: string }) => { entityId: string };
  hideGuidedSetup?: boolean;
  guidedSetup?: SsoProviderCreateGuidedSetup;
  createGuidedSetupAction?: SsoProviderCreateGuidedSetupAction;
  completeGuidedSetupAction?: SsoProviderCreateGuidedSetupAction;
}

export interface UseSsoProviderCreateOptions {
  createAction?: SsoProviderCreateProps['createAction'];
  customMessages?: SsoProviderCreateProps['customMessages'];
  readOnly?: SsoProviderCreateProps['readOnly'];
}

export interface UseSsoProviderCreateServiceOptions extends UseSsoProviderCreateOptions {
  shouldDeferSuccessToast?: () => boolean;
  canListDomains?: boolean;
}

export interface UseSsoProviderCreateServiceReturn {
  createProvider: (
    data: CreateIdentityProviderRequestContentPrivate,
  ) => Promise<IdpKnownResponse | undefined>;
  isCreating: boolean;
  isOrganizationBlocked: boolean;
  organizationDisplayName?: string;
  providerDomains: ProviderDetailsDomainsProps | null;
  notifyCreated: (providerName?: string | null) => void;
}

export interface UseSsoProviderCreateHookOptions extends UseSsoProviderCreateOptions {
  onNext?: (stepId: string, values: Partial<FormState>) => boolean;
  onPrevious?: (stepId: string, values: Partial<FormState>) => boolean;
  hideGuidedSetup?: boolean;
  guidedSetup?: SsoProviderCreateGuidedSetup;
  createGuidedSetupAction?: SsoProviderCreateGuidedSetupAction;
  completeGuidedSetupAction?: SsoProviderCreateGuidedSetupAction;
}

export interface UseSsoProviderCreateResult {
  permissions: IdpManagementPermissions;
  formData: FormState;
  setFormData: React.Dispatch<React.SetStateAction<FormState>>;
  detailsRef: React.RefObject<ProviderDetailsFormHandle | null>;
  configureRef: React.RefObject<ProviderConfigureHandle | null>;
  handleCreate: () => Promise<void>;
  isCreating: boolean;
  isLoadingConfig: boolean;
  filteredStrategies: IdpStrategy[];
  isLoadingIdpConfig: boolean;
  isIdpConfigError: boolean;
  refetchIdpConfig: () => Promise<unknown>;
  idpConfig?: GetIdpConfigurationResponseContent | null;
  providerDomains: ProviderDetailsDomainsProps | null;
  showThirdPartyAccess: boolean;
  isThirdPartyAccessReadOnly: boolean;
  thirdPartyAccessDefaultValue?: 'allow' | 'block';
  showCrossAppAccess: boolean;
  isCrossAppAccessReadOnly: boolean;
  getCrossAppAccessDefaultValue: () => CrossAppAccessStatus | undefined;
  isOrganizationBlocked: boolean;
  crossAppAccessDefaultValue?: CrossAppAccessStatus;
  guidedSetup?: SsoProviderCreateGuidedSetupState;
  createStepActions: (
    stepId: 'provider_details' | 'provider_configure',
    ref: React.RefObject<ProviderDetailsFormHandle | ProviderConfigureHandle | null>,
  ) => {
    onNextAction: () => Promise<boolean>;
    onPreviousAction: () => Promise<boolean>;
  };
}

export type FormState = {
  strategy?: IdpStrategy;
  details?: ProviderDetailsFormValues | null;
  configure?: ProviderConfigureFormValues | null;
};

export interface SsoProviderCreateViewProps
  extends UseSsoProviderCreateResult,
    Pick<
      SsoProviderCreateProps,
      | 'styling'
      | 'customMessages'
      | 'backButton'
      | 'onNext'
      | 'onPrevious'
      | 'resolveSamlMetadata'
      | 'connectionNamePrefix'
      | 'showSignRequest'
    > {
  strategy?: IdpStrategy;
  details?: ProviderDetailsFormValues | null;
  configure?: ProviderConfigureFormValues | null;
}
