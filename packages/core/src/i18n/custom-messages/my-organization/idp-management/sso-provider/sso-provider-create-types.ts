/**
 * Custom message type definitions for SSO provider create component.
 * @module sso-provider-create-types
 * @internal
 */

import type { SharedMessages } from '../../../shared/shared-types';
import type { SsoGuidedSetupMessages } from '../sso-guided-setup/sso-guided-setup-types';

import type { ThirdPartyAccessMessages, CrossAppAccessMessages } from './sso-provider-edit-types';
import type { SsoProviderTestMessages } from './sso-provider-test-types';

export interface ProviderSelectMessages {
  title?: string;
  description?: string;
}

export interface ProviderDetailsMessages {
  title?: string;
  description?: string;
  fields?: {
    name?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    display_name?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    domains?: {
      label?: string;
      label_optional?: string;
      placeholder?: string;
      helper_text?: string;
      empty_message?: string;
      error?: string;
      no_permission?: string;
      learn_more?: string;
    };
  };
  alerts?: {
    no_verified_domains?: {
      title?: string;
      description?: string;
    };
  };
}

/**
 * Interface for provider-specific field messages (used inside ProviderConfigureFieldsMessages.fields)
 */
export interface ProviderFieldsMessages {
  common?: {
    show_as_button?: {
      label?: string;
      helper_text?: string;
    };
    assign_membership_on_login?: {
      label?: string;
      helper_text?: string;
    };
    /** @deprecated No longer used; the connection source is chosen with radio buttons. */
    connection_method?: {
      automatic?: string;
      manual?: string;
    };
  };

  okta?: {
    domain?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    client_id?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    client_secret?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    icon_url?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    callback_url?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
  };

  adfs?: {
    meta_data_source?: {
      label?: string;
      helper_text?: string;
      options?: {
        meta_data_url?: {
          label?: string;
        };
        meta_data_file?: {
          label?: string;
        };
      };
    };
    meta_data_url?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    meta_data_location_url?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    federation_meta_data_file?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    upload_button_label?: string;
  };

  'google-apps'?: {
    domain?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    client_id?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    client_secret?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    icon_url?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    callback_url?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
  };

  oidc?: {
    type?: {
      label?: string;
      helper_text?: string;
      options?: {
        back_channel?: {
          label?: string;
        };
        front_channel?: {
          label?: string;
        };
      };
    };
    client_id?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    client_secret?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    discovery_url?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
  };

  pingfederate?: {
    ping_federate_baseurl?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    sign_cert?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    advanced_settings?: {
      title?: string;
      upload_button_label?: string;
      sign_request?: {
        label?: string;
        placeholder?: string;
        helper_text?: string;
        error?: string;
      };
      sign_request_algorithm?: {
        label?: string;
        placeholder?: string;
        helper_text?: string;
        error?: string;
      };
      sign_request_algorithm_digest?: {
        label?: string;
        placeholder?: string;
        helper_text?: string;
        error?: string;
      };
    };
  };

  samlp?: {
    meta_data_source?: {
      label?: string;
      helper_text?: string;
      options?: {
        meta_data_url?: {
          label?: string;
        };
        meta_data_file?: {
          label?: string;
        };
      };
    };
    meta_data_url?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    single_sign_on_login_url?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    cert?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    advanced_settings?: {
      title?: string;
      sign_request?: {
        label?: string;
        placeholder?: string;
        helper_text_metadata_file?: string;
        helper_text_metadata_url?: string;
        error?: string;
      };
      request_protocol_binding?: {
        label?: string;
        placeholder?: string;
        helper_text?: string;
        error?: string;
      };
      sign_request_algorithm?: {
        label?: string;
        placeholder?: string;
        helper_text?: string;
        error?: string;
      };
      sign_request_algorithm_digest?: {
        label?: string;
        placeholder?: string;
        helper_text?: string;
        error?: string;
      };
    };
  };

  waad?: {
    tenant_domain?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    client_id?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    client_secret?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    icon_url?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
    callback_url?: {
      label?: string;
      placeholder?: string;
      helper_text?: string;
      error?: string;
    };
  };
}

/**
 * Interface for provider configuration messages
 */
export interface ProviderConfigureMessages {
  title?: string;
  description?: string;
  guided_setup_button_text?: string;
  fields?: ProviderFieldsMessages;
  third_party_access?: ThirdPartyAccessMessages;
  cross_app_access?: CrossAppAccessMessages;
}

/**
 * Provider configuration field messages for strategy forms.
 */
export type ProviderConfigureFieldsMessages = Pick<ProviderConfigureMessages, 'fields'>;

export interface SsoProviderCreateMessages extends SharedMessages {
  header?: {
    title?: string;
    back_button_text?: string;
    change_provider_button_text?: string;
  };
  nextButtonLabel?: string;
  previousButtonLabel?: string;
  completeButtonLabel?: string;
  provider_select?: ProviderSelectMessages;
  provider_details?: ProviderDetailsMessages;
  provider_configure?: ProviderConfigureMessages;
  guided_setup?: SsoGuidedSetupMessages;
  test_provider?: SsoProviderTestMessages;
  notifications?: {
    general_error?: string;
    provider_create_success?: string;
    provider_create_duplicated_provider_error?: string;
  };
}
