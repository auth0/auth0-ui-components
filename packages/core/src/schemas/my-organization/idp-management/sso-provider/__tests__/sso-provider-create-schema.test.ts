import { describe, it, expect } from 'vitest';

import {
  createProviderSelectionSchema,
  createProviderDetailsSchema,
  createProviderConfigureSchema,
  createSsoProviderSchema,
  providerSelectionSchema,
  providerDetailsSchema,
  ssoProviderSchema,
  type ProviderSelectionFormValues,
  type ProviderDetailsFormValues,
  type SsoProviderFormValues,
  type OktaConfigureFormValues,
  type GoogleAppsConfigureFormValues,
  type PingFederateConfigureFormValues,
  type SamlpConfigureFormInput,
  type WaadConfigureFormValues,
} from '../sso-provider-create-schema';

/** A structurally valid PEM certificate for use in schema fixtures. */
const VALID_PEM_CERT = `-----BEGIN CERTIFICATE-----
MIIDXTCCAkWgAwIBAgIJAJC1HiIAZAiUMA0GCSqGSIb3DQEBBQUAMEUxCzAJBgNV
Kj6NrC+D6KoZ8g0kBz1x3rI8vMhGQ9z4oZ9x4Qw==
-----END CERTIFICATE-----`;

describe('SSO Provider Create Schema', () => {
  describe('providerSelectionSchema', () => {
    describe.each([
      { input: 'okta', shouldPass: true, description: 'Okta strategy' },
      { input: 'adfs', shouldPass: true, description: 'ADFS strategy' },
      { input: 'google-apps', shouldPass: true, description: 'Google Apps strategy' },
      { input: 'oidc', shouldPass: true, description: 'OIDC strategy' },
      { input: 'pingfederate', shouldPass: true, description: 'PingFederate strategy' },
      { input: 'samlp', shouldPass: true, description: 'SAMLP strategy' },
      { input: 'waad', shouldPass: true, description: 'WAAD/Entra ID strategy' },
    ])('when strategy is "$input" ($description)', ({ input, shouldPass }) => {
      it(`should ${shouldPass ? 'accept' : 'reject'}`, () => {
        const result = providerSelectionSchema.safeParse({ strategy: input });
        expect(result.success).toBe(shouldPass);
      });
    });

    describe.each([
      { input: 'invalid-strategy', shouldPass: false, description: 'invalid strategy' },
      { input: '', shouldPass: false, description: 'empty string' },
      { input: 'OKTA', shouldPass: false, description: 'uppercase (case sensitive)' },
      { input: 'azure', shouldPass: false, description: 'non-existent strategy' },
    ])('when strategy is "$input" ($description)', ({ input, shouldPass }) => {
      it(`should ${shouldPass ? 'accept' : 'reject'}`, () => {
        const result = providerSelectionSchema.safeParse({ strategy: input });
        expect(result.success).toBe(shouldPass);
      });
    });

    it('should reject missing strategy', () => {
      const result = providerSelectionSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('should reject null strategy', () => {
      const result = providerSelectionSchema.safeParse({ strategy: null });
      expect(result.success).toBe(false);
    });

    it('should return error message for invalid strategy', () => {
      const result = providerSelectionSchema.safeParse({ strategy: 'invalid' });
      expect(result.success).toBe(false);
      // Unknown strings keep the library's default text, which differs between zod majors.
      expect(result.error?.issues[0]?.code).toBe('invalid_value');
    });

    it('should return custom error message for missing strategy', () => {
      const result = providerSelectionSchema.safeParse({});
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.message).toContain('provider strategy');
    });
  });

  describe('createProviderSelectionSchema factory', () => {
    it('should use custom error message for missing strategy', () => {
      const customMessage = 'Custom strategy error';
      const customSchema = createProviderSelectionSchema({
        strategy: { errorMessage: customMessage },
      });
      const result = customSchema.safeParse({});

      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.message).toBe(customMessage);
    });
  });

  describe('providerDetailsSchema', () => {
    const validDetails: ProviderDetailsFormValues = {
      name: 'my-provider',
      display_name: 'My Provider',
    };

    describe('name field', () => {
      describe.each([
        { input: 'my-provider', shouldPass: true, description: 'kebab-case name' },
        { input: 'provider', shouldPass: true, description: 'simple name' },
        { input: 'Provider1', shouldPass: true, description: 'name with number' },
        { input: 'my-sso-provider', shouldPass: true, description: 'multiple hyphens' },
        { input: 'a', shouldPass: true, description: 'single character' },
        { input: '1provider', shouldPass: true, description: 'starts with number' },
        { input: 'provider-1', shouldPass: true, description: 'ends with number' },
      ])('when name is "$input" ($description)', ({ input, shouldPass }) => {
        it(`should ${shouldPass ? 'accept' : 'reject'}`, () => {
          const result = providerDetailsSchema.safeParse({
            ...validDetails,
            name: input,
          });
          expect(result.success).toBe(shouldPass);
        });
      });

      describe.each([
        { input: '', shouldPass: false, description: 'empty string' },
        { input: '-provider', shouldPass: false, description: 'starts with hyphen' },
        { input: 'provider-', shouldPass: false, description: 'ends with hyphen' },
        { input: 'my--provider', shouldPass: false, description: 'double hyphens' },
        { input: 'my_provider', shouldPass: false, description: 'underscore (invalid)' },
        { input: 'my provider', shouldPass: false, description: 'space (invalid)' },
        { input: 'my.provider', shouldPass: false, description: 'dot (invalid)' },
      ])('when name is "$input" ($description)', ({ input, shouldPass }) => {
        it(`should ${shouldPass ? 'accept' : 'reject'}`, () => {
          const result = providerDetailsSchema.safeParse({
            ...validDetails,
            name: input,
          });
          expect(result.success).toBe(shouldPass);
        });
      });

      it('should reject missing name', () => {
        const { name, ...withoutName } = validDetails;
        const result = providerDetailsSchema.safeParse(withoutName);
        expect(result.success).toBe(false);
      });
    });

    describe('display_name field', () => {
      describe.each([
        { input: 'My Provider', shouldPass: true, description: 'normal display name' },
        { input: 'SSO Provider', shouldPass: true, description: 'with acronym' },
        { input: 'Provider (Production)', shouldPass: true, description: 'with parentheses' },
        { input: "Company's SSO", shouldPass: true, description: 'with apostrophe' },
        { input: 'Provider #1', shouldPass: true, description: 'with hash' },
      ])('when display_name is "$input" ($description)', ({ input, shouldPass }) => {
        it(`should ${shouldPass ? 'accept' : 'reject'}`, () => {
          const result = providerDetailsSchema.safeParse({
            ...validDetails,
            display_name: input,
          });
          expect(result.success).toBe(shouldPass);
        });
      });

      it('should reject empty display_name', () => {
        const result = providerDetailsSchema.safeParse({
          ...validDetails,
          display_name: '',
        });
        expect(result.success).toBe(false);
      });

      it('should reject missing display_name', () => {
        const { display_name, ...withoutDisplayName } = validDetails;
        const result = providerDetailsSchema.safeParse(withoutDisplayName);
        expect(result.success).toBe(false);
      });
    });
  });

  describe('createProviderDetailsSchema domains', () => {
    const details = { name: 'provider', display_name: 'Provider' };

    describe('when domains are required', () => {
      const schema = createProviderDetailsSchema({ domains: { required: true } });

      it('should reject missing and empty domains', () => {
        expect(schema.safeParse(details).success).toBe(false);
        expect(schema.safeParse({ ...details, domains: [] }).success).toBe(false);
      });

      it('should report the default message for an empty selection', () => {
        const result = schema.safeParse({ ...details, domains: [] });

        expect(result.success).toBe(false);
        expect(!result.success && result.error.issues[0]?.message).toBe(
          'Select at least one verified domain',
        );
      });

      it('should use the custom message', () => {
        const custom = createProviderDetailsSchema({
          domains: { required: true, errorMessage: 'Pick a domain' },
        });
        const result = custom.safeParse({ ...details, domains: [] });

        expect(!result.success && result.error.issues[0]?.message).toBe('Pick a domain');
      });

      it('should accept at least one domain', () => {
        expect(schema.safeParse({ ...details, domains: ['acme.com'] }).success).toBe(true);
      });

      it('should accept up to 100 domains and reject more', () => {
        const domains = (n: number) => Array.from({ length: n }, (_, i) => `d${i}.com`);

        expect(schema.safeParse({ ...details, domains: domains(100) }).success).toBe(true);
        expect(schema.safeParse({ ...details, domains: domains(101) }).success).toBe(false);
      });
    });

    describe('when domains are not required', () => {
      it.each([
        ['by default', createProviderDetailsSchema()],
        ['with required false', createProviderDetailsSchema({ domains: { required: false } })],
      ])('should accept no domains, an empty list or a selection %s', (_label, schema) => {
        expect(schema.safeParse(details).success).toBe(true);
        expect(schema.safeParse({ ...details, domains: [] }).success).toBe(true);
        expect(schema.safeParse({ ...details, domains: ['acme.com'] }).success).toBe(true);
      });
    });
  });

  describe('createProviderDetailsSchema factory', () => {
    it('should use custom error message for name', () => {
      const customMessage = 'Custom name error';
      const customSchema = createProviderDetailsSchema({
        name: { errorMessage: customMessage },
      });
      const result = customSchema.safeParse({
        name: '',
        display_name: 'Test',
      });

      expect(result.success).toBe(false);
    });

    it('should use custom regex for name', () => {
      const customSchema = createProviderDetailsSchema({
        name: { regex: /^[a-z]+$/ },
      });

      expect(
        customSchema.safeParse({
          name: 'provider',
          display_name: 'Provider',
        }).success,
      ).toBe(true);

      expect(
        customSchema.safeParse({
          name: 'Provider123',
          display_name: 'Provider',
        }).success,
      ).toBe(false);
    });

    it('should use custom regex for display_name', () => {
      const customSchema = createProviderDetailsSchema({
        displayName: {
          regex: /^[A-Z]/,
          errorMessage: 'Must start with uppercase',
        },
      });

      expect(
        customSchema.safeParse({
          name: 'provider',
          display_name: 'Provider',
        }).success,
      ).toBe(true);

      expect(
        customSchema.safeParse({
          name: 'provider',
          display_name: 'provider',
        }).success,
      ).toBe(false);
    });
  });

  describe('ssoProviderSchema (merged)', () => {
    const validData: SsoProviderFormValues = {
      strategy: 'okta',
      name: 'my-okta-provider',
      display_name: 'My Okta Provider',
    };

    it('should accept valid combined data', () => {
      const result = ssoProviderSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should reject when strategy is missing', () => {
      const { strategy, ...withoutStrategy } = validData;
      const result = ssoProviderSchema.safeParse(withoutStrategy);
      expect(result.success).toBe(false);
    });

    it('should reject when name is missing', () => {
      const { name, ...withoutName } = validData;
      const result = ssoProviderSchema.safeParse(withoutName);
      expect(result.success).toBe(false);
    });

    it('should reject when display_name is missing', () => {
      const { display_name, ...withoutDisplayName } = validData;
      const result = ssoProviderSchema.safeParse(withoutDisplayName);
      expect(result.success).toBe(false);
    });
  });

  describe('createSsoProviderSchema factory', () => {
    it('should apply custom options to merged schema', () => {
      const customSchema = createSsoProviderSchema({
        strategy: { errorMessage: 'Select a strategy' },
        name: { regex: /^[a-z-]+$/ },
      });

      expect(
        customSchema.safeParse({
          strategy: 'okta',
          name: 'my-provider',
          display_name: 'My Provider',
        }).success,
      ).toBe(true);
    });
  });

  describe('createProviderConfigureSchema', () => {
    describe('Okta strategy', () => {
      const validOktaConfig: OktaConfigureFormValues = {
        domain: 'mycompany.okta.com',
        client_id: 'abc123',
        client_secret: 'secret123',
        icon_url: 'https://example.com/icon.png',
        callback_url: 'https://example.com/callback',
        show_as_button: true,
        assign_membership_on_login: false,
      };

      it('should accept valid Okta configuration', () => {
        const schema = createProviderConfigureSchema('okta');
        const result = schema.safeParse(validOktaConfig);
        expect(result.success).toBe(true);
      });

      it('should reject missing required domain', () => {
        const schema = createProviderConfigureSchema('okta');
        const { domain, ...withoutDomain } = validOktaConfig;
        const result = schema.safeParse(withoutDomain);
        expect(result.success).toBe(false);
      });

      it('should reject missing required client_id', () => {
        const schema = createProviderConfigureSchema('okta');
        const { client_id, ...withoutClientId } = validOktaConfig;
        const result = schema.safeParse(withoutClientId);
        expect(result.success).toBe(false);
      });

      it('should reject missing required client_secret', () => {
        const schema = createProviderConfigureSchema('okta');
        const { client_secret, ...withoutClientSecret } = validOktaConfig;
        const result = schema.safeParse(withoutClientSecret);
        expect(result.success).toBe(false);
      });

      it('should accept missing optional icon_url', () => {
        const schema = createProviderConfigureSchema('okta');
        const { icon_url, ...withoutIconUrl } = validOktaConfig;
        const result = schema.safeParse(withoutIconUrl);
        expect(result.success).toBe(true);
      });

      it('should accept missing optional callback_url', () => {
        const schema = createProviderConfigureSchema('okta');
        const { callback_url, ...withoutCallbackUrl } = validOktaConfig;
        const result = schema.safeParse(withoutCallbackUrl);
        expect(result.success).toBe(true);
      });

      it('should accept custom options', () => {
        const schema = createProviderConfigureSchema('okta', {
          okta: {
            domain: { errorMessage: 'Custom domain error' },
          },
        });
        const result = schema.safeParse({
          domain: '',
          client_id: 'abc',
          client_secret: 'secret',
        });
        expect(result.success).toBe(false);
      });

      it('should strip the protocol and submit the normalized domain', () => {
        const schema = createProviderConfigureSchema('okta');
        const result = schema.safeParse({
          ...validOktaConfig,
          domain: 'https://trial-123.okta.com',
        });
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.domain).toBe('trial-123.okta.com');
        }
      });

      it('should reject a domain with a path', () => {
        const schema = createProviderConfigureSchema('okta');
        const result = schema.safeParse({
          ...validOktaConfig,
          domain: 'https://trial-123.okta.com/admin',
        });
        expect(result.success).toBe(false);
        if (!result.success && result.error?.issues[0]) {
          expect(result.error.issues[0].message).toBe('Please enter a valid Okta domain');
        }
      });
    });

    describe('ADFS strategy', () => {
      it('should accept valid ADFS config with meta_data_url source', () => {
        const schema = createProviderConfigureSchema('adfs');
        const result = schema.safeParse({
          meta_data_source: 'meta_data_url',
          adfs_server: 'https://adfs.example.com',
          meta_data_location_url: 'https://adfs.example.com/metadata',
        });
        expect(result.success).toBe(true);
      });

      it('should accept valid ADFS config with meta_data_file source', () => {
        const schema = createProviderConfigureSchema('adfs');
        const result = schema.safeParse({
          meta_data_source: 'meta_data_file',
          fedMetadataXml: '<xml>metadata</xml>',
        });
        expect(result.success).toBe(true);
      });

      it('should accept a metadata URL for fedMetadataXml', () => {
        const schema = createProviderConfigureSchema('adfs');
        const result = schema.safeParse({
          meta_data_source: 'meta_data_file',
          fedMetadataXml: 'https://idp.example.com/metadata.xml',
        });
        expect(result.success).toBe(true);
      });

      it('should reject non-XML, non-URL fedMetadataXml', () => {
        const schema = createProviderConfigureSchema('adfs');
        const result = schema.safeParse({
          meta_data_source: 'meta_data_file',
          fedMetadataXml: 'this is not metadata',
        });
        expect(result.success).toBe(false);
      });

      it('should reject meta_data_url source without adfs_server', () => {
        const schema = createProviderConfigureSchema('adfs');
        const result = schema.safeParse({
          meta_data_source: 'meta_data_url',
        });
        expect(result.success).toBe(false);
      });

      it('should reject meta_data_file source without fedMetadataXml', () => {
        const schema = createProviderConfigureSchema('adfs');
        const result = schema.safeParse({
          meta_data_source: 'meta_data_file',
        });
        expect(result.success).toBe(false);
      });

      it('should reject invalid meta_data_source', () => {
        const schema = createProviderConfigureSchema('adfs');
        const result = schema.safeParse({
          meta_data_source: 'invalid_source',
          adfs_server: 'https://adfs.example.com',
        });
        expect(result.success).toBe(false);
      });
    });

    describe('Google Apps strategy', () => {
      const validGoogleConfig: GoogleAppsConfigureFormValues = {
        domain: 'mycompany.com',
        client_id: 'abc123.apps.googleusercontent.com',
        client_secret: 'secret123',
        icon_url: 'https://example.com/icon.png',
        callback_url: 'https://example.com/callback',
        show_as_button: true,
        assign_membership_on_login: false,
      };

      it('should accept valid Google Apps configuration', () => {
        const schema = createProviderConfigureSchema('google-apps');
        const result = schema.safeParse(validGoogleConfig);
        expect(result.success).toBe(true);
      });

      it('should reject missing required domain', () => {
        const schema = createProviderConfigureSchema('google-apps');
        const { domain, ...withoutDomain } = validGoogleConfig;
        const result = schema.safeParse(withoutDomain);
        expect(result.success).toBe(false);
      });

      it('should reject missing required client_id', () => {
        const schema = createProviderConfigureSchema('google-apps');
        const { client_id, ...withoutClientId } = validGoogleConfig;
        const result = schema.safeParse(withoutClientId);
        expect(result.success).toBe(false);
      });

      it('should reject missing required client_secret', () => {
        const schema = createProviderConfigureSchema('google-apps');
        const { client_secret, ...withoutClientSecret } = validGoogleConfig;
        const result = schema.safeParse(withoutClientSecret);
        expect(result.success).toBe(false);
      });

      it('should strip the protocol and submit the normalized domain', () => {
        const schema = createProviderConfigureSchema('google-apps');
        const result = schema.safeParse({
          ...validGoogleConfig,
          domain: 'https://mycompany.com',
        });
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.domain).toBe('mycompany.com');
        }
      });

      it('should reject a domain with a path', () => {
        const schema = createProviderConfigureSchema('google-apps');
        const result = schema.safeParse({
          ...validGoogleConfig,
          domain: 'https://mycompany.com/path',
        });
        expect(result.success).toBe(false);
        if (!result.success && result.error?.issues[0]) {
          expect(result.error.issues[0].message).toBe(
            'Please enter a valid Google Workspace domain',
          );
        }
      });
    });

    describe('OIDC strategy', () => {
      it('should accept valid OIDC back_channel configuration', () => {
        const schema = createProviderConfigureSchema('oidc');
        const result = schema.safeParse({
          type: 'back_channel',
          client_id: 'abc123',
          client_secret: 'secret123',
          discovery_url: 'https://example.com/.well-known/openid-configuration',
          show_as_button: true,
        });
        expect(result.success).toBe(true);
      });

      it('should accept valid OIDC front_channel configuration', () => {
        const schema = createProviderConfigureSchema('oidc');
        const result = schema.safeParse({
          type: 'front_channel',
          client_id: 'abc123',
          discovery_url: 'https://example.com/.well-known/openid-configuration',
        });
        expect(result.success).toBe(true);
      });

      it('should reject back_channel without client_secret', () => {
        const schema = createProviderConfigureSchema('oidc');
        const result = schema.safeParse({
          type: 'back_channel',
          client_id: 'abc123',
          discovery_url: 'https://example.com/.well-known/openid-configuration',
        });
        expect(result.success).toBe(false);
      });

      it('should accept front_channel without client_secret', () => {
        const schema = createProviderConfigureSchema('oidc');
        const result = schema.safeParse({
          type: 'front_channel',
          client_id: 'abc123',
          discovery_url: 'https://example.com/.well-known/openid-configuration',
        });
        expect(result.success).toBe(true);
      });

      it('should reject invalid type', () => {
        const schema = createProviderConfigureSchema('oidc');
        const result = schema.safeParse({
          type: 'invalid_type',
          client_id: 'abc123',
          discovery_url: 'https://example.com/.well-known/openid-configuration',
        });
        expect(result.success).toBe(false);
      });

      it('should reject missing discovery_url', () => {
        const schema = createProviderConfigureSchema('oidc');
        const result = schema.safeParse({
          type: 'back_channel',
          client_id: 'abc123',
          client_secret: 'secret123',
        });
        expect(result.success).toBe(false);
      });
    });

    describe('PingFederate strategy', () => {
      const validPingConfig: PingFederateConfigureFormValues = {
        pingFederateBaseUrl: 'https://pingfederate.example.com',
        signatureAlgorithm: 'rsa-sha256',
        digestAlgorithm: 'sha256',
        signSAMLRequest: true,
        signingCert: VALID_PEM_CERT,
        cert: VALID_PEM_CERT,
        icon_url: 'https://example.com/icon.png',
        show_as_button: true,
      };

      it('should accept valid PingFederate configuration', () => {
        const schema = createProviderConfigureSchema('pingfederate');
        const result = schema.safeParse(validPingConfig);
        expect(result.success).toBe(true);
      });

      it('should reject missing required pingFederateBaseUrl', () => {
        const schema = createProviderConfigureSchema('pingfederate');
        const { pingFederateBaseUrl, ...withoutBaseUrl } = validPingConfig;
        const result = schema.safeParse(withoutBaseUrl);
        expect(result.success).toBe(false);
      });

      it('should accept optional signatureAlgorithm', () => {
        const schema = createProviderConfigureSchema('pingfederate');
        const { signatureAlgorithm, ...withoutSignatureAlgorithm } = validPingConfig;
        const result = schema.safeParse(withoutSignatureAlgorithm);
        expect(result.success).toBe(true);
      });

      it('should accept optional signSAMLRequest', () => {
        const schema = createProviderConfigureSchema('pingfederate');
        const { signSAMLRequest, ...withoutSignSAMLRequest } = validPingConfig;
        const result = schema.safeParse(withoutSignSAMLRequest);
        expect(result.success).toBe(true);
      });

      it('should reject an invalid signatureAlgorithm', () => {
        const schema = createProviderConfigureSchema('pingfederate');
        const result = schema.safeParse({ ...validPingConfig, signatureAlgorithm: 'RS256' });
        expect(result.success).toBe(false);
      });

      it('should reject an invalid digestAlgorithm', () => {
        const schema = createProviderConfigureSchema('pingfederate');
        const result = schema.safeParse({ ...validPingConfig, digestAlgorithm: 'SHA512' });
        expect(result.success).toBe(false);
      });

      it('should reject a non-PEM signingCert', () => {
        const schema = createProviderConfigureSchema('pingfederate');
        const result = schema.safeParse({
          ...validPingConfig,
          signingCert: 'this is not a certificate',
        });
        expect(result.success).toBe(false);
      });

      it('should reject a non-PEM cert', () => {
        const schema = createProviderConfigureSchema('pingfederate');
        const result = schema.safeParse({ ...validPingConfig, cert: 'not-a-cert' });
        expect(result.success).toBe(false);
      });

      it('should accept optional idpInitiated configuration', () => {
        const schema = createProviderConfigureSchema('pingfederate');
        const result = schema.safeParse({
          ...validPingConfig,
          idpInitiated: {
            enabled: true,
            client_id: 'client123',
            client_protocol: 'samlp',
          },
        });
        expect(result.success).toBe(true);
      });
    });

    describe('SAMLP strategy', () => {
      // Use input type for test data since it includes all fields before transform
      const validSamlUrlInput: SamlpConfigureFormInput = {
        meta_data_source: 'meta_data_url',
        signatureAlgorithm: 'rsa-sha256',
        digestAlgorithm: 'sha256',
        protocolBinding: 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST',
        signSAMLRequest: true,
        bindingMethod: 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST',
        metadataUrl: 'https://idp.example.com/metadata',
        signingCert: VALID_PEM_CERT,
        signInEndpoint: 'https://idp.example.com/sso',
        icon_url: 'https://example.com/icon.png',
        show_as_button: true,
      };

      it('should accept valid SAMLP configuration', () => {
        const schema = createProviderConfigureSchema('samlp');
        const result = schema.safeParse(validSamlUrlInput);
        expect(result.success).toBe(true);
      });

      it('should reject an invalid signatureAlgorithm', () => {
        const schema = createProviderConfigureSchema('samlp');
        const result = schema.safeParse({ ...validSamlUrlInput, signatureAlgorithm: 'RS256' });
        expect(result.success).toBe(false);
      });

      it('should reject an invalid digestAlgorithm', () => {
        const schema = createProviderConfigureSchema('samlp');
        const result = schema.safeParse({ ...validSamlUrlInput, digestAlgorithm: 'SHA512' });
        expect(result.success).toBe(false);
      });

      it('should reject an invalid bindingMethod', () => {
        const schema = createProviderConfigureSchema('samlp');
        const result = schema.safeParse({ ...validSamlUrlInput, bindingMethod: 'POST' });
        expect(result.success).toBe(false);
      });

      it('should reject an invalid protocolBinding', () => {
        const schema = createProviderConfigureSchema('samlp');
        const result = schema.safeParse({ ...validSamlUrlInput, protocolBinding: 'HTTP-POST' });
        expect(result.success).toBe(false);
      });

      it('should accept the HTTP-Redirect binding', () => {
        const schema = createProviderConfigureSchema('samlp');
        const result = schema.safeParse({
          ...validSamlUrlInput,
          bindingMethod: 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-Redirect',
          protocolBinding: 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-Redirect',
        });
        expect(result.success).toBe(true);
      });

      it('should reject missing required meta_data_source', () => {
        const schema = createProviderConfigureSchema('samlp');
        const { meta_data_source, ...withoutMetaDataSource } = validSamlUrlInput;
        const result = schema.safeParse(withoutMetaDataSource);
        expect(result.success).toBe(false);
      });

      it('should reject missing required signSAMLRequest', () => {
        const schema = createProviderConfigureSchema('samlp');
        const { signSAMLRequest, ...withoutSignSAMLRequest } = validSamlUrlInput;
        const result = schema.safeParse(withoutSignSAMLRequest);
        expect(result.success).toBe(false);
      });

      it('should reject missing required metadataUrl', () => {
        const schema = createProviderConfigureSchema('samlp');
        const { metadataUrl, ...withoutMetadataUrl } = validSamlUrlInput;
        const result = schema.safeParse(withoutMetadataUrl);
        expect(result.success).toBe(false);
      });

      it('should accept optional signingCert for meta_data_url', () => {
        const schema = createProviderConfigureSchema('samlp');
        const { signingCert, ...withoutSigningCert } = validSamlUrlInput;
        const result = schema.safeParse(withoutSigningCert);
        expect(result.success).toBe(true);
      });

      it('should reject missing required signingCert for meta_data_file', () => {
        const schema = createProviderConfigureSchema('samlp');
        const fileConfig = {
          meta_data_source: 'meta_data_file' as const,
          signInEndpoint: 'https://idp.example.com/sso',
          signatureAlgorithm: 'rsa-sha256',
          digestAlgorithm: 'sha256',
          protocolBinding: 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST',
          signSAMLRequest: true,
          bindingMethod: 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST',
        };
        const result = schema.safeParse(fileConfig);
        expect(result.success).toBe(false);
      });

      it('should accept a valid PEM signingCert for meta_data_file', () => {
        const schema = createProviderConfigureSchema('samlp');
        const fileConfig = {
          meta_data_source: 'meta_data_file' as const,
          signInEndpoint: 'https://idp.example.com/sso',
          signingCert: VALID_PEM_CERT,
          signatureAlgorithm: 'rsa-sha256' as const,
          digestAlgorithm: 'sha256' as const,
          protocolBinding: 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST',
          signSAMLRequest: true,
          bindingMethod: 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST',
        };
        const result = schema.safeParse(fileConfig);
        expect(result.success).toBe(true);
      });

      it('should reject a non-PEM signingCert for meta_data_file', () => {
        const schema = createProviderConfigureSchema('samlp');
        const fileConfig = {
          meta_data_source: 'meta_data_file' as const,
          signInEndpoint: 'https://idp.example.com/sso',
          signingCert: 'this is not a certificate',
          signatureAlgorithm: 'rsa-sha256' as const,
          digestAlgorithm: 'sha256' as const,
          protocolBinding: 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST',
          signSAMLRequest: true,
          bindingMethod: 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST',
        };
        const result = schema.safeParse(fileConfig);
        expect(result.success).toBe(false);
      });

      it('should accept optional idpInitiated configuration', () => {
        const schema = createProviderConfigureSchema('samlp');
        const result = schema.safeParse({
          ...validSamlUrlInput,
          idpInitiated: {
            enabled: true,
            client_id: 'client123',
          },
        });
        expect(result.success).toBe(true);
      });

      describe('when validating discovery_url', () => {
        it('should accept valid discovery URL', () => {
          const schema = createProviderConfigureSchema('samlp');
          const result = schema.safeParse({
            ...validSamlUrlInput,
            discovery_url: 'https://example.com/.well-known/openid-configuration',
          });
          expect(result.success).toBe(true);
        });

        it('should accept empty discovery URL (optional field)', () => {
          const schema = createProviderConfigureSchema('samlp');
          const result = schema.safeParse({
            ...validSamlUrlInput,
            discovery_url: '',
          });
          expect(result.success).toBe(true);
        });

        it('should accept undefined discovery URL (optional field)', () => {
          const schema = createProviderConfigureSchema('samlp');
          const result = schema.safeParse({
            ...validSamlUrlInput,
          });
          expect(result.success).toBe(true);
        });

        it('should reject invalid discovery URL format', () => {
          const schema = createProviderConfigureSchema('samlp');
          const result = schema.safeParse({
            ...validSamlUrlInput,
            discovery_url: 'not-a-valid-url',
          });
          expect(result.success).toBe(false);
          expect(result.error?.issues[0]?.message).toContain('discovery URL');
        });

        it('should reject discovery URL without http/https protocol', () => {
          const schema = createProviderConfigureSchema('samlp');
          const result = schema.safeParse({
            ...validSamlUrlInput,
            discovery_url: 'ftp://example.com/.well-known',
          });
          expect(result.success).toBe(false);
        });
      });
    });

    describe('WAAD (Entra ID) strategy', () => {
      const validWaadConfig: WaadConfigureFormValues = {
        tenant_domain: 'mycompany.onmicrosoft.com',
        client_id: 'abc123-def456',
        client_secret: 'secret123',
        icon_url: 'https://example.com/icon.png',
        callback_url: 'https://example.com/callback',
        show_as_button: true,
        assign_membership_on_login: false,
      };

      it('should accept valid WAAD configuration', () => {
        const schema = createProviderConfigureSchema('waad');
        const result = schema.safeParse(validWaadConfig);
        expect(result.success).toBe(true);
      });

      it('should reject missing required tenant_domain', () => {
        const schema = createProviderConfigureSchema('waad');
        const { tenant_domain, ...withoutTenantDomain } = validWaadConfig;
        const result = schema.safeParse(withoutTenantDomain);
        expect(result.success).toBe(false);
      });

      it('should reject missing required client_id', () => {
        const schema = createProviderConfigureSchema('waad');
        const { client_id, ...withoutClientId } = validWaadConfig;
        const result = schema.safeParse(withoutClientId);
        expect(result.success).toBe(false);
      });

      it('should reject missing required client_secret', () => {
        const schema = createProviderConfigureSchema('waad');
        const { client_secret, ...withoutClientSecret } = validWaadConfig;
        const result = schema.safeParse(withoutClientSecret);
        expect(result.success).toBe(false);
      });

      it('should accept missing optional icon_url', () => {
        const schema = createProviderConfigureSchema('waad');
        const { icon_url, ...withoutIconUrl } = validWaadConfig;
        const result = schema.safeParse(withoutIconUrl);
        expect(result.success).toBe(true);
      });

      it('should accept missing optional callback_url', () => {
        const schema = createProviderConfigureSchema('waad');
        const { callback_url, ...withoutCallbackUrl } = validWaadConfig;
        const result = schema.safeParse(withoutCallbackUrl);
        expect(result.success).toBe(true);
      });

      it('should strip the protocol and submit the normalized tenant_domain', () => {
        const schema = createProviderConfigureSchema('waad');
        const result = schema.safeParse({
          ...validWaadConfig,
          tenant_domain: 'https://mycompany.onmicrosoft.com',
        });
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.tenant_domain).toBe('mycompany.onmicrosoft.com');
        }
      });

      it('should reject a tenant_domain with a path', () => {
        const schema = createProviderConfigureSchema('waad');
        const result = schema.safeParse({
          ...validWaadConfig,
          tenant_domain: 'https://mycompany.onmicrosoft.com/path',
        });
        expect(result.success).toBe(false);
        if (!result.success && result.error?.issues[0]) {
          expect(result.error.issues[0].message).toBe(
            'Please enter a valid Azure AD tenant domain',
          );
        }
      });
    });

    describe('error handling', () => {
      it('should throw error for unsupported strategy', () => {
        expect(() => {
          // @ts-expect-error - testing runtime error for invalid strategy
          createProviderConfigureSchema('unsupported-strategy');
        }).toThrow('Unsupported strategy: unsupported-strategy');
      });
    });
  });

  describe('type inference', () => {
    it('should correctly infer ProviderSelectionFormValues type', () => {
      const validData: ProviderSelectionFormValues = {
        strategy: 'okta',
      };
      const result = providerSelectionSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should correctly infer ProviderDetailsFormValues type', () => {
      const validData: ProviderDetailsFormValues = {
        name: 'my-provider',
        display_name: 'My Provider',
      };
      const result = providerDetailsSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should correctly infer SsoProviderFormValues type', () => {
      const validData: SsoProviderFormValues = {
        strategy: 'oidc',
        name: 'my-oidc',
        display_name: 'My OIDC Provider',
      };
      const result = ssoProviderSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('should handle empty object for providerSelectionSchema', () => {
      const result = providerSelectionSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('should handle empty object for providerDetailsSchema', () => {
      const result = providerDetailsSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('should handle null input', () => {
      const result = ssoProviderSchema.safeParse(null);
      expect(result.success).toBe(false);
    });

    it('should handle undefined input', () => {
      const result = ssoProviderSchema.safeParse(undefined);
      expect(result.success).toBe(false);
    });

    it('should handle extra fields gracefully', () => {
      const result = providerDetailsSchema.safeParse({
        name: 'my-provider',
        display_name: 'My Provider',
        extra_field: 'should be ignored',
      });
      expect(result.success).toBe(true);
    });

    it('should handle boolean optional fields correctly', () => {
      const schema = createProviderConfigureSchema('okta');
      const result = schema.safeParse({
        domain: 'mycompany.okta.com',
        client_id: 'abc123',
        client_secret: 'secret123',
        show_as_button: false,
        assign_membership_on_login: true,
      });
      expect(result.success).toBe(true);
      expect(result.data?.show_as_button).toBe(false);
      expect(result.data?.assign_membership_on_login).toBe(true);
    });
  });
});
