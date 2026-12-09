/**
 * Custom message type definitions.
 * @module domain-table-types
 * @internal
 */

import type { SharedMessages } from '../../shared/shared-types';

export interface DomainTableMessages extends SharedMessages {
  domain_table?: {
    header?: {
      title?: string;
      description?: string;
      create_button_text?: string;
    };
    table?: {
      empty_message?: string;
      columns?: {
        domain?: string;
        status?: string;
        use_for_discovery?: string;
      };
      discovery?: {
        switch_label?: string;
        locked_tooltip?: string;
        unverified_tooltip?: string;
        permission_tooltip?: string;
      };
      actions?: {
        configure_button_text?: string;
        view_button_text?: string;
        verify_button_text?: string;
        delete_button_text?: string;
      };
    };
    notifications?: {
      fetch_providers_error?: string;
      fetch_domains_error?: string;
      /** @deprecated This key has no effect. Use domain_create.success instead */
      domain_create_success?: string;
      /** @deprecated This key has no effect. Use domain_create.error instead */
      domain_create_error?: string;
      /** @deprecated This key has no effect. Use domain_verify.success instead */
      domain_verify_success?: string;
      /** @deprecated This key has no effect. Use domain_verify.error instead */
      domain_verify_error?: string;
      /** @deprecated This key has no effect. Use domain_verify.verification_failed instead */
      domain_verify_verification_failed?: string;
      /** @deprecated This key has no effect. Use domain_delete.success instead */
      domain_delete_success?: string;
      /** @deprecated This key has no effect. Use domain_delete.error instead */
      domain_delete_error?: string;
      /** @deprecated This key has no effect. Use domain_associate_provider.success instead */
      domain_associate_provider_success?: string;
      /** @deprecated This key has no effect. Use domain_associate_provider.error instead */
      domain_associate_provider_error?: string;
      /** @deprecated This key has no effect. Use domain_delete_provider.success instead */
      domain_delete_provider_success?: string;
      /** @deprecated This key has no effect. Use domain_delete_provider.error instead */
      domain_delete_provider_error?: string;
      domain_create?: {
        success?: string;
        error?: string;
      };
      domain_verify?: {
        success?: string;
        error?: string;
        verification_failed?: string;
        success_discovery_on?: string;
      };
      domain_delete?: {
        success?: string;
        error?: string;
      };
      domain_associate_provider?: {
        success?: string;
        error?: string;
      };
      domain_delete_provider?: {
        success?: string;
        error?: string;
      };
      domain_discovery_update?: {
        success_on?: string;
        success_off?: string;
        error?: string;
      };
    };
  };
  shared?: {
    domain_statuses?: {
      pending?: string;
      verified?: string;
      failed?: string;
    };
  };
}
