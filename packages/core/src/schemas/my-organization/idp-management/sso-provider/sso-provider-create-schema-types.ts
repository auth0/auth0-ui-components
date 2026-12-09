/**
 * SSO provider creation schema type definitions.
 * @module sso-provider-create-schema-types
 * @internal
 */

/**
 * Schema configuration for Step 1: Provider Selection.
 * @internal
 */
export interface ProviderSelectionSchema {
  strategy?: {
    required?: boolean;
    errorMessage?: string;
  };
}

/**
 * Schema configuration for Step 2: Provider Details.
 * @internal
 */
export interface ProviderDetailsSchema {
  name?: {
    regex?: RegExp;
    errorMessage?: string;
    minLength?: number;
    maxLength?: number;
    required?: boolean;
  };
  displayName?: {
    regex?: RegExp;
    errorMessage?: string;
    minLength?: number;
    maxLength?: number;
    required?: boolean;
  };
  domains?: {
    errorMessage?: string;
    required?: boolean;
  };
}

/**
 * Schema configuration for Step 3: Provider Configure
 */
export interface ProviderConfigureSchema {
  okta?: {
    domain?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    client_id?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    client_secret?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    icon_url?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    callback_url?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    show_as_button?: {
      required?: boolean;
      errorMessage?: string;
    };
    assign_membership_on_login?: {
      required?: boolean;
      errorMessage?: string;
    };
  };

  adfs?: {
    meta_data_source?: {
      required?: boolean;
      errorMessage?: string;
    };
    meta_data_location_url?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    adfs_server?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    fedMetadataXml?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    show_as_button?: {
      required?: boolean;
      errorMessage?: string;
    };
    assign_membership_on_login?: {
      required?: boolean;
      errorMessage?: string;
    };
  };

  'google-apps'?: {
    domain?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    client_id?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    client_secret?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    icon_url?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    callback_url?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    show_as_button?: {
      required?: boolean;
      errorMessage?: string;
    };
    assign_membership_on_login?: {
      required?: boolean;
      errorMessage?: string;
    };
  };

  oidc?: {
    type?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    client_id?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    client_secret?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    discovery_url?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    isFrontChannel?: boolean;
    show_as_button?: {
      required?: boolean;
      errorMessage?: string;
    };
    assign_membership_on_login?: {
      required?: boolean;
      errorMessage?: string;
    };
  };

  pingfederate?: {
    signatureAlgorithm?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    digestAlgorithm?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    signSAMLRequest?: {
      errorMessage?: string;
      required?: boolean;
    };
    metadataUrl?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    signingCert?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    idpInitiated?: {
      errorMessage?: string;
      required?: boolean;
    };
    icon_url?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    show_as_button?: {
      required?: boolean;
      errorMessage?: string;
    };
    assign_membership_on_login?: {
      required?: boolean;
      errorMessage?: string;
    };
  };

  samlp?: {
    meta_data_source?: {
      required?: boolean;
      errorMessage?: string;
    };
    signInEndpoint?: {
      required?: boolean;
      errorMessage?: string;
    };
    signatureAlgorithm?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    digestAlgorithm?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    protocolBinding?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    signSAMLRequest?: {
      errorMessage?: string;
      required?: boolean;
    };
    bindingMethod?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    metadataUrl?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    signingCert?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    idpInitiated?: {
      errorMessage?: string;
      required?: boolean;
    };
    icon_url?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    show_as_button?: {
      required?: boolean;
      errorMessage?: string;
    };
    assign_membership_on_login?: {
      required?: boolean;
      errorMessage?: string;
    };
  };

  waad?: {
    domain?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    client_id?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    client_secret?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    icon_url?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    callback_url?: {
      regex?: RegExp;
      errorMessage?: string;
      minLength?: number;
      maxLength?: number;
      required?: boolean;
    };
    show_as_button?: {
      required?: boolean;
      errorMessage?: string;
    };
    assign_membership_on_login?: {
      required?: boolean;
      errorMessage?: string;
    };
  };
}

export interface SsoProviderSchema
  extends ProviderSelectionSchema,
    ProviderDetailsSchema,
    ProviderConfigureSchema {}
