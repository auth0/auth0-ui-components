/**
 * Okta SSO provider configuration form.
 * @module okta-sso-configure-form
 * @internal
 */

import {
  createProviderConfigureSchema,
  STRATEGIES,
  type OktaConfigureFormValues,
} from '@auth0/universal-components-core';
import * as React from 'react';

import { CommonConfigureFields } from '@/components/auth0/my-organization/shared/idp-management/sso-provider-create/provider-configure/common-configure-fields';
import { getConnectionAccessDefaults } from '@/components/auth0/my-organization/shared/idp-management/sso-provider-create/provider-configure/connection-access-defaults';
import { SsoCallbackUrlField } from '@/components/auth0/my-organization/shared/idp-management/sso-provider-shared/sso-callback-url-field';
import { SsoClientCredentialsFields } from '@/components/auth0/my-organization/shared/idp-management/sso-provider-shared/sso-client-credentials-fields';
import { SsoIdpDomainField } from '@/components/auth0/my-organization/shared/idp-management/sso-provider-shared/sso-idp-domain-field';
import { Form } from '@/components/ui/form';
import { useServiceProviderValues } from '@/hooks/my-organization/idp-management/sso-provider-shared/use-service-provider-values';
import { useStrategyConfigureForm } from '@/hooks/my-organization/idp-management/sso-provider-shared/use-strategy-configure-form';
import { useProviderFormMode } from '@/hooks/my-organization/use-provider-form-mode';
import { OKTA_HELP_LINKS } from '@/lib/constants/my-organization/idp-management/idp-management-constants';
import { cn } from '@/lib/utils';
import type {
  OktaConfigureFormHandle,
  OktaConfigureFormProps,
} from '@/types/my-organization/idp-management/sso-provider/sso-provider-create-types';

const schema = createProviderConfigureSchema('okta');

export const OktaProviderForm = React.forwardRef<OktaConfigureFormHandle, OktaConfigureFormProps>(
  function OktaProviderForm(
    {
      initialData,
      readOnly = false,
      isLoginSettingsReadOnly = readOnly,
      customMessages = {},
      className,
      onFormDirty,
      idpConfig,
      mode = 'create',
      showThirdPartyAccess = false,
      isThirdPartyAccessReadOnly = false,
      isOrganizationBlocked = false,
      showCrossAppAccess = false,
      isCrossAppAccessReadOnly = false,
      crossAppAccessDefaultValue,
      styling,
    },
    ref,
  ) {
    const { showCopyButtons } = useProviderFormMode(mode);
    const { callbackUrl } = useServiceProviderValues();

    const oktaData = initialData as OktaConfigureFormValues | undefined;

    const form = useStrategyConfigureForm(ref, {
      schema,
      readOnly,
      isLoginSettingsReadOnly,
      onFormDirty,
      defaultValues: {
        domain: oktaData?.domain || '',
        client_id: oktaData?.client_id || '',
        client_secret: oktaData?.client_secret || '',
        icon_url: oktaData?.icon_url || '',
        callback_url: oktaData?.callback_url || callbackUrl,
        show_as_button: oktaData?.show_as_button ?? false,
        assign_membership_on_login: oktaData?.assign_membership_on_login ?? false,
        ...getConnectionAccessDefaults(
          oktaData,
          crossAppAccessDefaultValue,
          mode,
          showCrossAppAccess,
          showThirdPartyAccess,
        ),
      },
    });

    return (
      <Form {...form}>
        <div className={cn('space-y-6', className)}>
          <SsoIdpDomainField
            name="domain"
            messageKey="fields.okta.domain"
            helpUrl={OKTA_HELP_LINKS.domain}
            readOnly={readOnly}
            customMessages={customMessages}
          />

          <SsoClientCredentialsFields
            messageKey="fields.okta"
            helpUrls={{
              clientId: OKTA_HELP_LINKS.client_id,
              clientSecret: OKTA_HELP_LINKS.client_secret,
            }}
            showCopyButton={showCopyButtons}
            readOnly={readOnly}
            customMessages={customMessages}
          />

          <SsoCallbackUrlField messageKey="fields.okta" customMessages={customMessages} />

          <CommonConfigureFields
            idpConfig={idpConfig}
            readOnly={isLoginSettingsReadOnly}
            customMessages={customMessages}
            strategy={STRATEGIES.OKTA}
            showThirdPartyAccess={showThirdPartyAccess}
            isThirdPartyAccessReadOnly={isThirdPartyAccessReadOnly}
            isOrganizationBlocked={isOrganizationBlocked}
            showCrossAppAccess={showCrossAppAccess}
            isCrossAppAccessReadOnly={isCrossAppAccessReadOnly}
            classes={styling?.classes}
          />
        </div>
      </Form>
    );
  },
);
