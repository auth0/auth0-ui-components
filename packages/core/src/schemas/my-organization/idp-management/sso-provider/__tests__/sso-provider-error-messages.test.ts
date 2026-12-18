import { describe, it, expect } from 'vitest';

import {
  createProviderDetailsSchema,
  createProviderSelectionSchema,
} from '../sso-provider-create-schema';
import { createDeleteProviderSchema } from '../sso-provider-delete-schema';

/**
 * Pins the exact user-facing message for each "required" vs "wrong type" case.
 * Guards message behaviour across schema-library upgrades, where the error
 * customisation API differs between "missing" and "invalid type" issues.
 */
const messagesOf = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.success ? [] : (result.error?.issues.map((issue) => issue.message) ?? []);

describe('SSO provider schema error messages', () => {
  describe('provider selection', () => {
    const schema = createProviderSelectionSchema();
    const custom = createProviderSelectionSchema({ strategy: { errorMessage: 'Custom strategy' } });

    it('reports the required message when strategy is missing', () => {
      expect(messagesOf(schema.safeParse({}))).toEqual(['Please select a provider strategy']);
    });

    it.each([null, 123])('reports the invalid message when strategy is %s', (strategy) => {
      expect(messagesOf(schema.safeParse({ strategy }))).toEqual([
        'Please select a valid provider strategy',
      ]);
    });

    it('uses the custom message for both missing and wrongly typed strategy', () => {
      expect(messagesOf(custom.safeParse({}))).toEqual(['Custom strategy']);
      expect(messagesOf(custom.safeParse({ strategy: 123 }))).toEqual(['Custom strategy']);
    });

    it('rejects an unknown strategy string', () => {
      expect(schema.safeParse({ strategy: 'not-a-strategy' }).success).toBe(false);
    });
  });

  describe('provider details', () => {
    const schema = createProviderDetailsSchema({ domains: { required: true } });
    const valid = { name: 'provider', display_name: 'Provider', domains: ['example.com'] };

    it('reports the required message for a missing name', () => {
      const { name: _name, ...rest } = valid;
      expect(messagesOf(schema.safeParse(rest))).toEqual(['Please enter a valid provider name']);
    });

    it('reports the required message for a missing display_name', () => {
      const { display_name: _displayName, ...rest } = valid;
      expect(messagesOf(schema.safeParse(rest))).toEqual(['Please enter a valid display name']);
    });

    it('reports the required message for missing domains', () => {
      const { domains: _domains, ...rest } = valid;
      expect(messagesOf(schema.safeParse(rest))).toEqual(['Select at least one verified domain']);
    });

    it('uses custom messages for missing name, display_name and domains', () => {
      const custom = createProviderDetailsSchema({
        name: { errorMessage: 'Name needed' },
        displayName: { errorMessage: 'Display name needed' },
        domains: { required: true, errorMessage: 'Domain needed' },
      });
      const result = custom.safeParse({});
      expect(messagesOf(result)).toEqual(['Name needed', 'Display name needed', 'Domain needed']);
    });

    it('keeps the empty-string messages distinct from the required messages', () => {
      expect(messagesOf(schema.safeParse({ ...valid, name: '' }))).toContain(
        'Provider name is required',
      );
      expect(messagesOf(schema.safeParse({ ...valid, display_name: '' }))).toContain(
        'Display name is required',
      );
    });

    it('rejects wrongly typed values (default library message is not pinned)', () => {
      expect(schema.safeParse({ ...valid, name: 5 }).success).toBe(false);
      expect(schema.safeParse({ ...valid, display_name: null }).success).toBe(false);
      expect(schema.safeParse({ ...valid, domains: 'example.com' }).success).toBe(false);
      expect(schema.safeParse({ ...valid, domains: [1] }).success).toBe(false);
    });
  });

  describe('provider delete', () => {
    const schema = createDeleteProviderSchema('my-provider');
    const custom = createDeleteProviderSchema('my-provider', {
      providerName: { errorMessage: 'Type the name' },
    });

    it('reports the required message when providerName is missing', () => {
      expect(messagesOf(schema.safeParse({}))).toEqual(['Provider name is required']);
    });

    it('uses the custom message when providerName is missing', () => {
      expect(messagesOf(custom.safeParse({}))).toEqual(['Type the name']);
    });

    it.each([null, 5])('rejects providerName %s', (providerName) => {
      expect(schema.safeParse({ providerName }).success).toBe(false);
    });
  });
});
