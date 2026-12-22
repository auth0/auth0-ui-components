/**
 * Form setup shared by the SSO strategy configure forms.
 * @module use-strategy-configure-form
 */

import { zodResolver } from '@hookform/resolvers/zod';
import * as React from 'react';
import {
  useForm,
  type FieldValues,
  type Path,
  type Resolver,
  type UseFormReturn,
} from 'react-hook-form';
import type { z } from 'zod';

import { FORM_REVALIDATE_MODE, FORM_VALIDATION_MODE } from '@/lib/constants/form-constants';
import { LOGIN_SETTING_FIELDS } from '@/lib/constants/my-organization/idp-management/idp-management-constants';
import type {
  StrategyConfigureFormHandle,
  UseStrategyConfigureFormOptions,
} from '@/types/my-organization/idp-management/sso-provider/sso-provider-shared-types';

/**
 * Whether a form field is one of the login settings.
 * @param name - Field name.
 * @returns `true` when the field is a login setting.
 */
function isLoginSettingField<TValues extends FieldValues>(name: string): name is Path<TValues> {
  return LOGIN_SETTING_FIELDS.some((field) => field === name);
}

/**
 * Creates a strategy configure form with an imperative handle.
 * @param ref - Forwarded ref.
 * @param options - Form options.
 * @param options.schema - Validation schema.
 * @param options.defaultValues - Initial values.
 * @param options.readOnly - Connection fields are read-only: validate on submit only.
 * @param options.isLoginSettingsReadOnly - Login settings are read-only; defaults to `readOnly`.
 * @param options.onFormDirty - Dirty state callback.
 * @param options.getData - Custom `getData`.
 * @param options.reset - Custom `reset`.
 * @returns The form.
 */
export function useStrategyConfigureForm<TSchema extends z.ZodType<FieldValues, FieldValues>>(
  ref: React.ForwardedRef<StrategyConfigureFormHandle<z.infer<TSchema>>>,
  {
    schema,
    defaultValues,
    readOnly = false,
    isLoginSettingsReadOnly = readOnly,
    onFormDirty,
    getData,
    reset,
  }: UseStrategyConfigureFormOptions<TSchema>,
): UseFormReturn<z.infer<TSchema>> {
  const form = useForm<z.infer<TSchema>>({
    // zodResolver cannot infer a generic schema's output type; the cast restores it.
    resolver: zodResolver(schema) as unknown as Resolver<z.infer<TSchema>>,
    mode: readOnly ? 'onSubmit' : FORM_VALIDATION_MODE,
    reValidateMode: FORM_REVALIDATE_MODE,
    defaultValues,
  });

  const { isDirty } = form.formState;

  const onlyLoginSettingsEditable = readOnly && !isLoginSettingsReadOnly;

  React.useEffect(() => {
    onFormDirty?.(isDirty);
  }, [isDirty, onFormDirty]);

  React.useImperativeHandle(ref, () => ({
    validate: () =>
      onlyLoginSettingsEditable
        ? form.trigger(Object.keys(form.getValues()).filter(isLoginSettingField<z.infer<TSchema>>))
        : form.trigger(),
    getData: () => (getData ? getData(form) : form.getValues()),
    getValues: () => form.getValues(),
    isDirty: () => form.formState.isDirty,
    reset: (data) => {
      if (reset) {
        reset(form, data);
      } else if (data) {
        form.reset(data);
      } else {
        form.reset();
      }
    },
  }));

  return form;
}

/**
 * Parses values with the schema, or returns them unchanged when invalid.
 * @param schema - Validation schema.
 * @param values - Values to parse.
 * @returns The parsed or original values.
 */
export function parseStrategyConfigureValues<TSchema extends z.ZodType<FieldValues, FieldValues>>(
  schema: TSchema,
  values: z.infer<TSchema>,
): z.infer<TSchema> {
  const result = schema.safeParse(values);
  return result.success ? result.data : values;
}
