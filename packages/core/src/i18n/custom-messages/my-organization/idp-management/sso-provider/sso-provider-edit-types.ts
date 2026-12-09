/**
 * Custom message type definitions for SSO provider edit component.
 * @module sso-provider-edit-types
 * @internal
 */

import type { SharedMessages } from '../../../shared/shared-types';
import type { SsoDomainTabMessages } from '../sso-domain/sso-domain-tab-types';
import type { SsoProvisioningSetupMessages } from '../sso-guided-setup/sso-guided-setup-types';
import type { GoogleWorkspaceProvisioningNotificationMessages } from '../sso-provisioning/google-workspace-provisioning-types';
import type { SsoProvisioningTabMessages } from '../sso-provisioning/sso-provisioning-tab-types';

import type {
  ProviderConfigureFieldsMessages,
  ProviderDetailsMessages,
} from './sso-provider-create-types';
import type {
  SsoProvideDeleteMessages,
  SsoProvideRemoveMessages,
} from './sso-provider-delete-types';
import type { SsoProviderTestMessages } from './sso-provider-test-types';

export interface SsoProviderEditMessages extends SharedMessages {
  header?: {
    back_button_text?: string;
    enable_provider_tooltip_text?: string;
    disable_provider_tooltip_text?: string;
    enable_provider_blocked_domains_tooltip_text?: string;
    enable_provider_access_restricted_tooltip_text?: string;
  };
  tabs?: {
    sso?: {
      name?: string;
      content?: SsoProviderTabMessages;
    };
    provisioning?: {
      name?: string;
      content?: SsoProvisioningTabMessages;
    };
    domains?: {
      name?: string;
      content?: SsoDomainTabMessages;
    };
  };
  provisioning_setup?: SsoProvisioningSetupMessages;
}

export interface SsoProviderTabMessages {
  title?: string;
  access_alerts?: {
    limited?: string;
    readonly?: string;
  };
  attribute_sync_alert?: AttributeSyncAlertMessages;
  delete?: SsoProvideDeleteMessages;
  remove?: SsoProvideRemoveMessages;
  test_provider?: SsoProviderTestMessages;
  details?: SsoProviderDetailsMessages;
  description?: string;
}

export interface AttributeSyncAlertMessages extends SharedMessages {
  title?: string;
  description?: string;
  sync_button_label?: string;
  access_restricted_tooltip_text?: string;
  sync_modal?: {
    title?: string;
    description?: string;
    actions?: {
      cancel_button_label?: string;
      proceed_button_label?: string;
    };
  };
}

export interface ThirdPartyAccessMessages {
  title?: string;
  label?: string;
  helper_text?: string;
  organization_blocked_helper_text?: string;
}

export interface CrossAppAccessMessages {
  title?: string;
  label?: string;
  helper_text?: string;
  domain_verification_text?: string;
  saml_description?: string;
  saml_discovery_url_label?: string;
  saml_discovery_url_placeholder?: string;
  saml_discovery_url_helper?: string;
}

export interface SsoProviderDetailsMessages {
  submit_button_label?: string;
  unsaved_changes_text?: string;
  details_fields?: ProviderDetailsMessages;
  configure_fields?: ProviderConfigureFieldsMessages;
  mappings?: SsoProviderAttributeMappingsMessages;
  third_party_access?: ThirdPartyAccessMessages;
  cross_app_access?: CrossAppAccessMessages;
}

export interface SsoProviderNotificationMessages {
  delete_success?: string;
  remove_success?: string;
  update_success?: string;
  general_error?: string;
  provisioning_disabled_success?: string;
  /** @deprecated Use scim_token_delete_success instead */
  scim_token_delete_sucess?: string;
  scim_token_delete_success?: string;
  sso_attributes_sync_success?: string;
  provisioning_attributes_sync_success?: string;
  google_workspace_provisioning?: GoogleWorkspaceProvisioningNotificationMessages;
  test_provider_start_error?: string;
}

interface AttributeMappingSectionMessages {
  title?: string;
  description?: string;
  empty?: string;
  table?: {
    columns?: {
      attribute_name_label?: string;
      external_field_label?: string;
    };
    tags?: {
      updated?: string;
      removed?: string;
      new?: string;
    };
  };
}

export interface SsoProviderAttributeMappingsMessages {
  title?: string;
  description?: string;
  description_provider_tab?: string;
  external_namespace?: {
    label?: string;
  };
  required?: AttributeMappingSectionMessages;
  optional?: AttributeMappingSectionMessages;
}
