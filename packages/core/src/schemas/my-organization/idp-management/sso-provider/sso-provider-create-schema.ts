/**
 * SSO provider creation schema for form validation.
 * @module sso-provider-create-schema
 * @internal
 */

import {
  createBooleanSchema,
  createDomainFieldSchema,
  createEnumSchema,
  createFieldSchema,
  COMMON_FIELD_CONFIGS,
  type FieldOptions,
  type BooleanFieldOptions,
} from '@core/schemas/common/common-schemas';
import { asKeyOptional } from '@core/schemas/common/key-optional';
import { AVAILABLE_STRATEGY_LIST } from '@core/services/my-organization/idp-management/sso-provider/sso-provider-constants';
import type { IdpStrategy } from '@core/services/my-organization/idp-management/sso-provider/sso-provider-types';
import { z } from 'zod';

import type {
  ProviderConfigureSchema,
  ProviderSelectionSchema,
  ProviderDetailsSchema,
  SsoProviderSchema,
} from './sso-provider-create-schema-types';

/** Allowed SAML/PingFederate signature algorithms. */
export const SIGNATURE_ALGORITHMS = ['rsa-sha1', 'rsa-sha256'] as const;

/** Allowed SAML/PingFederate digest algorithms. */
export const DIGEST_ALGORITHMS = ['sha1', 'sha256'] as const;

/** Allowed SAML protocol bindings (SAML 2.0 binding URNs). */
export const PROTOCOL_BINDINGS = [
  'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-Redirect',
  'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST',
] as const;

/** @internal */
interface OktaOptions {
  domain?: FieldOptions;
  client_id?: FieldOptions;
  client_secret?: FieldOptions;
  icon_url?: FieldOptions;
  callback_url?: FieldOptions;
}

interface AdfsOptions {
  meta_data_source?: FieldOptions;
  meta_data_location_url?: FieldOptions;
  adfs_server?: FieldOptions;
  fedMetadataXml?: FieldOptions;
}

interface GoogleAppsOptions {
  domain?: FieldOptions;
  client_id?: FieldOptions;
  client_secret?: FieldOptions;
  icon_url?: FieldOptions;
  callback_url?: FieldOptions;
}

interface OidcOptions {
  type?: FieldOptions;
  client_id?: FieldOptions;
  client_secret?: FieldOptions;
  discovery_url?: FieldOptions;
  isFrontChannel?: boolean;
}

interface PingFederateOptions {
  pingFederateBaseUrl?: FieldOptions;
  signatureAlgorithm?: FieldOptions;
  digestAlgorithm?: FieldOptions;
  signSAMLRequest?: BooleanFieldOptions;
  signingCert?: FieldOptions;
  cert?: FieldOptions;
  icon_url?: FieldOptions;
  idpInitiated?: FieldOptions;
}

interface SamlpOptions {
  signatureAlgorithm?: FieldOptions;
  digestAlgorithm?: FieldOptions;
  protocolBinding?: FieldOptions;
  signSAMLRequest?: BooleanFieldOptions;
  bindingMethod?: FieldOptions;
  metadataUrl?: FieldOptions;
  signInEndpoint?: FieldOptions;
  signingCert?: FieldOptions;
  icon_url?: FieldOptions;
  idpInitiated?: FieldOptions;
}

interface WaadOptions {
  tenant_domain?: FieldOptions;
  client_id?: FieldOptions;
  client_secret?: FieldOptions;
  icon_url?: FieldOptions;
  callback_url?: FieldOptions;
}

const STRATEGY_BUILDERS = {
  okta: (options: OktaOptions = {}) =>
    z.object({
      domain: createDomainFieldSchema(
        COMMON_FIELD_CONFIGS.domain,
        { ...options.domain, required: true },
        'Please enter a valid Okta domain',
      ),
      client_id: createFieldSchema(COMMON_FIELD_CONFIGS.client_id, {
        ...options.client_id,
        required: true,
      }),
      client_secret: createFieldSchema(COMMON_FIELD_CONFIGS.client_secret, {
        ...options.client_secret,
        required: true,
      }),
      icon_url: createFieldSchema(COMMON_FIELD_CONFIGS.icon_url, {
        ...options.icon_url,
        required: false,
      }),
      callback_url: createFieldSchema(COMMON_FIELD_CONFIGS.callback_url, {
        ...options.callback_url,
        required: false,
      }),
      show_as_button: z.boolean().optional(),
      assign_membership_on_login: z.boolean().optional(),
      use_for_third_party_client_access: z.boolean().optional(),
      cross_app_access_resource_app: z
        .object({
          status: z.enum(['enabled', 'disabled']),
        })
        .optional(),
    }),

  adfs: (options: AdfsOptions = {}) =>
    z
      .discriminatedUnion('meta_data_source', [
        z.object({
          meta_data_source: z.literal('meta_data_url'),
          adfs_server: createFieldSchema(
            COMMON_FIELD_CONFIGS.url,
            { ...options.adfs_server, required: true },
            'Please enter a valid ADFS server URL',
          ),
          meta_data_location_url: createFieldSchema(
            COMMON_FIELD_CONFIGS.url,
            options.meta_data_location_url,
            'Please enter a valid metadata location URL',
          ),
          fedMetadataXml: z.string().optional(),
          show_as_button: z.boolean().optional(),
          assign_membership_on_login: z.boolean().optional(),
          use_for_third_party_client_access: z.boolean().optional(),
          cross_app_access_resource_app: z
            .object({
              status: z.enum(['enabled', 'disabled']),
            })
            .optional(),
        }),
        z.object({
          meta_data_source: z.literal('meta_data_file'),
          fedMetadataXml: createFieldSchema(
            COMMON_FIELD_CONFIGS.metadata,
            { ...options.fedMetadataXml, required: true },
            'Please provide a Federation Metadata XML file',
          ),
          adfs_server: z.string().optional(),
          meta_data_location_url: z.string().optional(),
          show_as_button: z.boolean().optional(),
          assign_membership_on_login: z.boolean().optional(),
          use_for_third_party_client_access: z.boolean().optional(),
          cross_app_access_resource_app: z
            .object({
              status: z.enum(['enabled', 'disabled']),
            })
            .optional(),
        }),
      ])
      .transform((data) => {
        if (data.meta_data_source === 'meta_data_url') {
          const { fedMetadataXml, ...rest } = data;
          return rest;
        }
        const { adfs_server, meta_data_location_url, ...rest } = data;
        return rest;
      }),

  'google-apps': (options: GoogleAppsOptions = {}) =>
    z.object({
      domain: createDomainFieldSchema(
        COMMON_FIELD_CONFIGS.domain,
        { ...options.domain, required: true },
        'Please enter a valid Google Workspace domain',
      ),
      client_id: createFieldSchema(COMMON_FIELD_CONFIGS.client_id, {
        ...options.client_id,
        required: true,
      }),
      client_secret: createFieldSchema(COMMON_FIELD_CONFIGS.client_secret, {
        ...options.client_secret,
        required: true,
      }),
      icon_url: createFieldSchema(COMMON_FIELD_CONFIGS.icon_url, {
        ...options.icon_url,
        required: false,
      }),
      callback_url: createFieldSchema(COMMON_FIELD_CONFIGS.callback_url, {
        ...options.callback_url,
        required: false,
      }),
      show_as_button: z.boolean().optional(),
      assign_membership_on_login: z.boolean().optional(),
      use_for_third_party_client_access: z.boolean().optional(),
      cross_app_access_resource_app: z
        .object({
          status: z.enum(['enabled', 'disabled']),
        })
        .optional(),
    }),

  oidc: (options: OidcOptions = {}) => {
    const commonFields = {
      client_id: createFieldSchema(COMMON_FIELD_CONFIGS.client_id, {
        ...options.client_id,
        required: true,
      }),
      discovery_url: createFieldSchema(
        COMMON_FIELD_CONFIGS.url,
        { ...options.discovery_url, required: true },
        'Please enter a valid discovery URL',
      ),
      show_as_button: z.boolean().optional(),
      assign_membership_on_login: z.boolean().optional(),
      use_for_third_party_client_access: z.boolean().optional(),
      cross_app_access_resource_app: z
        .object({
          status: z.enum(['enabled', 'disabled']),
        })
        .optional(),
    };

    return z.discriminatedUnion('type', [
      // Scenario A: Back Channel (Client Secret is REQUIRED)
      z.object({
        type: z.literal('back_channel'),
        client_secret: createFieldSchema(COMMON_FIELD_CONFIGS.client_secret, {
          ...options.client_secret,
          required: true, // STRICTLY REQUIRED
        }),
        ...commonFields,
      }),

      // Scenario B: Front Channel (Client Secret is OPTIONAL/HIDDEN)
      z.object({
        type: z.literal('front_channel'),
        client_secret: createFieldSchema(COMMON_FIELD_CONFIGS.client_secret, {
          ...options.client_secret,
          required: false,
        }),
        ...commonFields,
      }),
    ]);
  },

  pingfederate: (options: PingFederateOptions = {}) =>
    z.object({
      pingFederateBaseUrl: createFieldSchema(
        COMMON_FIELD_CONFIGS.url,
        { ...options.pingFederateBaseUrl, required: true },
        'Please enter a valid PingFederate base URL',
      ),
      signatureAlgorithm: createEnumSchema(SIGNATURE_ALGORITHMS, {
        required: false,
        errorMessage: options.signatureAlgorithm?.errorMessage,
      }),
      digestAlgorithm: createEnumSchema(DIGEST_ALGORITHMS, {
        required: false,
        errorMessage: options.digestAlgorithm?.errorMessage,
      }),
      signSAMLRequest: createBooleanSchema({
        required: false,
        errorMessage:
          options.signSAMLRequest?.errorMessage ?? 'SAML request signing option is required',
      }),
      signingCert: createFieldSchema(
        COMMON_FIELD_CONFIGS.certificate,
        { ...options.signingCert, required: true },
        'Please enter a valid signing certificate',
      ),
      cert: createFieldSchema(COMMON_FIELD_CONFIGS.certificate, {
        ...options.cert,
        required: false,
      }),
      idpInitiated: z
        .object({
          enabled: z.boolean().optional(),
          client_id: z.string().optional(),
          client_protocol: z.string().optional(),
          client_authorizequery: z.string().optional(),
        })
        .optional(),
      icon_url: createFieldSchema(COMMON_FIELD_CONFIGS.icon_url, {
        ...options.icon_url,
        required: false,
      }),
      show_as_button: z.boolean().optional(),
      assign_membership_on_login: z.boolean().optional(),
      use_for_third_party_client_access: z.boolean().optional(),
      cross_app_access_resource_app: z
        .object({
          status: z.enum(['enabled', 'disabled']),
        })
        .optional(),
    }),

  samlp: (options: SamlpOptions = {}) => {
    const commonFields = {
      signSAMLRequest: createBooleanSchema({
        required: true,
        errorMessage:
          options.signSAMLRequest?.errorMessage ?? 'SAML request signing option is required',
      }),
      bindingMethod: createEnumSchema(PROTOCOL_BINDINGS, {
        required: false,
        errorMessage: options.bindingMethod?.errorMessage,
      }),
      signatureAlgorithm: createEnumSchema(SIGNATURE_ALGORITHMS, {
        required: false,
        errorMessage: options.signatureAlgorithm?.errorMessage,
      }),
      digestAlgorithm: createEnumSchema(DIGEST_ALGORITHMS, {
        required: false,
        errorMessage: options.digestAlgorithm?.errorMessage,
      }),
      protocolBinding: createEnumSchema(PROTOCOL_BINDINGS, {
        required: false,
        errorMessage: options.protocolBinding?.errorMessage,
      }),
      idpInitiated: z
        .object({
          enabled: z.boolean().optional(),
          client_id: z.string().optional(),
          client_protocol: z.string().optional(),
          client_authorizequery: z.string().optional(),
        })
        .optional(),
      icon_url: createFieldSchema(COMMON_FIELD_CONFIGS.icon_url, {
        ...options.icon_url,
        required: false,
      }),
      show_as_button: z.boolean().optional(),
      assign_membership_on_login: z.boolean().optional(),
      use_for_third_party_client_access: z.boolean().optional(),
      cross_app_access_resource_app: z
        .object({
          status: z.enum(['enabled', 'disabled']),
        })
        .optional(),
      discovery_url: createFieldSchema(
        COMMON_FIELD_CONFIGS.url,
        { required: false },
        'Please enter a valid discovery URL',
      ),
      callback_url: z.string().optional(),
      acs_url: z.string().optional(),
      sp_metadata_url: z.string().optional(),
    };

    return z
      .discriminatedUnion('meta_data_source', [
        // Scenario A: Metadata URL (URL is Required)
        z.object({
          meta_data_source: z.literal('meta_data_url'),
          metadataUrl: createFieldSchema(
            COMMON_FIELD_CONFIGS.url,
            { ...options.metadataUrl, required: true },
            'Please enter a valid metadata URL',
          ),
          signingCert: z.string().optional(),
          signInEndpoint: z.string().optional(),
          ...commonFields,
        }),

        // Scenario B: Metadata File (signingCert is Required)
        z.object({
          meta_data_source: z.literal('meta_data_file'),
          signingCert: createFieldSchema(COMMON_FIELD_CONFIGS.certificate, {
            ...options.signingCert,
            required: true,
          }),
          signInEndpoint: createFieldSchema(
            COMMON_FIELD_CONFIGS.url,
            { ...options.signInEndpoint, required: true },
            'Please enter a valid URL',
          ),
          // Allow metadataUrl to exist (optional)
          metadataUrl: z.string().optional(),
          ...commonFields,
        }),
      ])
      .transform((data) => {
        if (data.meta_data_source === 'meta_data_url') {
          const { signInEndpoint, signingCert, ...rest } = data;
          return rest;
        }
        const { metadataUrl, ...rest } = data;
        return rest;
      });
  },

  waad: (options: WaadOptions = {}) =>
    z.object({
      tenant_domain: createDomainFieldSchema(
        COMMON_FIELD_CONFIGS.domain,
        { ...options.tenant_domain, required: true },
        'Please enter a valid Azure AD tenant domain',
      ),
      client_id: createFieldSchema(COMMON_FIELD_CONFIGS.client_id, {
        ...options.client_id,
        required: true,
      }),
      client_secret: createFieldSchema(COMMON_FIELD_CONFIGS.client_secret, {
        ...options.client_secret,
        required: true,
      }),
      icon_url: createFieldSchema(COMMON_FIELD_CONFIGS.icon_url, {
        ...options.icon_url,
        required: false,
      }),
      callback_url: createFieldSchema(COMMON_FIELD_CONFIGS.callback_url, {
        ...options.callback_url,
        required: false,
      }),
      show_as_button: z.boolean().optional(),
      assign_membership_on_login: z.boolean().optional(),
      use_for_third_party_client_access: z.boolean().optional(),
      cross_app_access_resource_app: z
        .object({
          status: z.enum(['enabled', 'disabled']),
        })
        .optional(),
    }),
} as const;

/**
 * Creates a schema for Step 1: Provider Selection
 */

/**
 * Creates a schema for Step 1: Provider Selection
 * @param options - Configuration options
 * @returns Zod schema for provider selection
 */
export const createProviderSelectionSchema = (options: ProviderSelectionSchema = {}) => {
  const { strategy = {} } = options;
  return z.object({
    strategy: z.enum(AVAILABLE_STRATEGY_LIST as [IdpStrategy, ...IdpStrategy[]], {
      // Custom text for a missing or non-string value; unknown strings keep the library message.
      error: (issue) => {
        if (issue.input === undefined) {
          return strategy.errorMessage || 'Please select a provider strategy';
        }
        return typeof issue.input === 'string'
          ? undefined
          : strategy.errorMessage || 'Please select a valid provider strategy';
      },
    }),
  });
};

/** Upper bound on selectable domains */
const MAX_DOMAINS = 100;

/**
 * Creates a schema for Step 2: Provider Details
 * @param options - Configuration options
 * @returns Zod schema for provider details
 */
export const createProviderDetailsSchema = (options: ProviderDetailsSchema = {}) => {
  const { name = {}, displayName = {}, domains = {} } = options;
  const domainsMessage = domains.errorMessage || 'Select at least one verified domain';
  const domainsSchema = z
    .array(z.string(), {
      error: (issue) => (issue.input === undefined ? domainsMessage : undefined),
    })
    .max(MAX_DOMAINS, `Select at most ${MAX_DOMAINS} domains`);

  return z.object({
    name: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? name.errorMessage || 'Please enter a valid provider name'
            : undefined,
      })
      .min(1, 'Provider name is required')
      .regex(
        name.regex || /^[a-zA-Z0-9](-[a-zA-Z0-9]|[a-zA-Z0-9])*$/,
        "The name of the connection. Must start and end with an alphanumeric character and can only contain alphanumeric characters and '-'. Max length 128",
      ),
    display_name: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? displayName.errorMessage || 'Please enter a valid display name'
            : undefined,
      })
      .min(1, 'Display name is required')
      .regex(
        displayName.regex || /.*/,
        displayName.errorMessage || 'Please enter a valid display name',
      ),
    // Keeps `domains` an optional key in the inferred form type (as it was under zod 3);
    // runtime still rejects a missing value when `required` is set.
    domains: asKeyOptional(
      domains.required ? domainsSchema.min(1, domainsMessage) : domainsSchema.optional(),
    ),
  });
};

type StrategySchemaMap = {
  okta: ReturnType<typeof STRATEGY_BUILDERS.okta>;
  adfs: ReturnType<typeof STRATEGY_BUILDERS.adfs>;
  'google-apps': ReturnType<(typeof STRATEGY_BUILDERS)['google-apps']>;
  oidc: ReturnType<typeof STRATEGY_BUILDERS.oidc>;
  pingfederate: ReturnType<(typeof STRATEGY_BUILDERS)['pingfederate']>;
  samlp: ReturnType<typeof STRATEGY_BUILDERS.samlp>;
  waad: ReturnType<typeof STRATEGY_BUILDERS.waad>;
};

/**
 * Creates a dynamic schema for Step 3: Provider Configuration based on strategy
 * @param strategy - Authentication strategy
 * @param options - Configuration options
 * @returns Zod schema for provider configuration
 */
export function createProviderConfigureSchema<T extends IdpStrategy>(
  strategy: T,
  options: ProviderConfigureSchema = {},
): StrategySchemaMap[T] {
  const strategyOptions = { ...(options[strategy] || {}) };
  const builder = STRATEGY_BUILDERS[strategy];

  if (!builder) {
    throw new Error(`Unsupported strategy: ${strategy}`);
  }

  return builder(strategyOptions as Parameters<typeof builder>[0]) as StrategySchemaMap[T];
}

/**
 * Creates a complete schema for SSO provider form validation that combines all three steps
 * @param options - Configuration options
 * @returns Combined Zod schema for SSO provider
 */
export const createSsoProviderSchema = (options: SsoProviderSchema = {}) => {
  const selectionSchema = createProviderSelectionSchema(options);
  const detailsSchema = createProviderDetailsSchema(options);
  return selectionSchema.extend(detailsSchema.shape);
};

export const providerSelectionSchema = createProviderSelectionSchema();
export const providerDetailsSchema = createProviderDetailsSchema();
export const ssoProviderSchema = createSsoProviderSchema();

export type ProviderSelectionFormValues = z.infer<typeof providerSelectionSchema>;
export type ProviderDetailsFormValues = z.infer<typeof providerDetailsSchema>;
export type SsoProviderFormValues = z.infer<typeof ssoProviderSchema>;

export type OktaConfigureFormValues = z.infer<ReturnType<typeof STRATEGY_BUILDERS.okta>>;
export type AdfsConfigureFormValues = z.infer<ReturnType<typeof STRATEGY_BUILDERS.adfs>>;
export type AdfsConfigureFormInput = z.input<ReturnType<typeof STRATEGY_BUILDERS.adfs>>;
export type GoogleAppsConfigureFormValues = z.infer<
  ReturnType<(typeof STRATEGY_BUILDERS)['google-apps']>
>;
export type OidcConfigureFormValues = z.infer<ReturnType<typeof STRATEGY_BUILDERS.oidc>>;
export type PingFederateConfigureFormValues = z.infer<
  ReturnType<(typeof STRATEGY_BUILDERS)['pingfederate']>
>;
export type SamlpConfigureFormValues = z.infer<ReturnType<typeof STRATEGY_BUILDERS.samlp>>;
export type SamlpConfigureFormInput = z.input<ReturnType<typeof STRATEGY_BUILDERS.samlp>>;
export type WaadConfigureFormValues = z.infer<ReturnType<typeof STRATEGY_BUILDERS.waad>>;

export type ProviderConfigureFormValues =
  | OktaConfigureFormValues
  | AdfsConfigureFormValues
  | GoogleAppsConfigureFormValues
  | OidcConfigureFormValues
  | PingFederateConfigureFormValues
  | SamlpConfigureFormValues
  | WaadConfigureFormValues;
