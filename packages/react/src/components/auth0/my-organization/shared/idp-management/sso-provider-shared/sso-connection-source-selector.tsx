/**
 * Chooses how a SAML-family connection is configured: automatically (metadata URL) or manually.
 * @module sso-connection-source-selector
 * @internal
 */

import { useFormContext } from 'react-hook-form';

import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useTranslator } from '@/hooks/shared/use-translator';
import { SAML_CONNECTION_SOURCES } from '@/lib/constants/my-organization/idp-management/idp-management-constants';
import type {
  SamlConnectionSource,
  SsoConnectionSourceSelectorProps,
} from '@/types/my-organization/idp-management/sso-provider/sso-provider-shared-types';

/**
 * Selector bound to the `meta_data_source` form field.
 * @param props - Component props.
 * @param props.messageKey - Message key prefix for the label and radio options.
 * @param props.readOnly - Disable editing.
 * @param props.panels - Fields shown for each source; only the selected source's are rendered.
 * @param props.customMessages - Custom translation messages.
 * @returns JSX element
 */
export function SsoConnectionSourceSelector({
  messageKey,
  readOnly = false,
  panels,
  customMessages = {},
}: SsoConnectionSourceSelectorProps) {
  const { t } = useTranslator(
    'idp_management.create_sso_provider.provider_configure',
    customMessages,
  );
  const { control } = useFormContext();

  return (
    <FormField
      control={control}
      name="meta_data_source"
      render={({ field }) => (
        <>
          <FormItem>
            <FormLabel className="text-label font-medium">{t(`${messageKey}.label`)}</FormLabel>
            <FormControl>
              <RadioGroup
                aria-label={t(`${messageKey}.label`)}
                value={field.value}
                onValueChange={field.onChange}
                disabled={readOnly}
                className="flex flex-col space-y-2"
              >
                {SAML_CONNECTION_SOURCES.map((source) => (
                  <div key={source} className="flex items-center space-x-2">
                    <RadioGroupItem value={source} id={source} />
                    <Label htmlFor={source} className="text-sm font-normal cursor-pointer">
                      {t(`${messageKey}.options.${source}.label`)}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </FormControl>
            <FormMessage role="alert" className="text-left text-paragraph" />
          </FormItem>
          {panels?.[field.value as SamlConnectionSource]}
        </>
      )}
    />
  );
}
