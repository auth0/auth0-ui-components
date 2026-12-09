import {
  createProviderConfigureSchema,
  type OidcConfigureFormValues,
} from '@auth0/universal-components-core';
import { act, renderHook } from '@testing-library/react';
import * as React from 'react';
import type { DefaultValues } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';

import {
  parseStrategyConfigureValues,
  useStrategyConfigureForm,
} from '../use-strategy-configure-form';

import type { StrategyConfigureFormHandle } from '@/types/my-organization/idp-management/sso-provider/sso-provider-shared-types';

const schema = createProviderConfigureSchema('oidc');

const defaults: OidcConfigureFormValues = {
  discovery_url: '',
  type: 'back_channel',
  client_id: '',
  client_secret: '',
};

function setup(
  options: Partial<
    Omit<Parameters<typeof useStrategyConfigureForm<typeof schema>>[1], 'schema'>
  > = {},
) {
  const ref = React.createRef<StrategyConfigureFormHandle<OidcConfigureFormValues>>();
  const hook = renderHook(() =>
    useStrategyConfigureForm(ref, {
      schema,
      defaultValues: defaults as DefaultValues<OidcConfigureFormValues>,
      ...options,
    }),
  );
  return { ref, hook };
}

describe('useStrategyConfigureForm', () => {
  it('exposes the current values through getData', () => {
    const { ref, hook } = setup();

    act(() => hook.result.current.setValue('client_id', 'abc'));

    expect(ref.current?.getData().client_id).toBe('abc');
  });

  it('validates with the strategy schema', async () => {
    const { ref } = setup();

    let valid = true;
    await act(async () => {
      valid = (await ref.current?.validate()) ?? true;
    });

    expect(valid).toBe(false);
  });

  describe('when the connection fields are locked but the login settings are open', () => {
    it('does not block on connection fields the admin cannot fill in, such as the client secret', async () => {
      const { ref } = setup({ readOnly: true, isLoginSettingsReadOnly: false });

      let valid = false;
      await act(async () => {
        valid = (await ref.current?.validate()) ?? false;
      });

      expect(valid).toBe(true);
    });

    it('does not mark the read-only fields invalid', async () => {
      const { ref, hook } = setup({ readOnly: true, isLoginSettingsReadOnly: false });

      await act(async () => {
        await ref.current?.validate();
      });

      expect(hook.result.current.getFieldState('client_secret').error).toBeUndefined();
      expect(hook.result.current.getFieldState('client_id').error).toBeUndefined();
    });

    it('still returns every value, so the caller decides what to send', async () => {
      const { ref, hook } = setup({ readOnly: true, isLoginSettingsReadOnly: false });

      act(() => hook.result.current.setValue('client_id', 'abc'));

      expect(ref.current?.getData()).toMatchObject({ client_id: 'abc', client_secret: '' });
    });
  });

  it('still validates every field when everything is locked, as in guided setup after the provider exists', async () => {
    const { ref } = setup({ readOnly: true });

    let valid = true;
    await act(async () => {
      valid = (await ref.current?.validate()) ?? true;
    });

    expect(valid).toBe(false);
  });

  it('still validates every field when only the login settings are locked', async () => {
    const { ref } = setup({ readOnly: false, isLoginSettingsReadOnly: true });

    let valid = true;
    await act(async () => {
      valid = (await ref.current?.validate()) ?? true;
    });

    expect(valid).toBe(false);
  });

  it('marks the empty required fields invalid when the connection fields are editable', async () => {
    const { ref, hook } = setup({ readOnly: false });

    await act(async () => {
      await ref.current?.validate();
    });

    expect(hook.result.current.getFieldState('client_secret').error).toBeDefined();
  });

  it('reports dirty state through the handle and onFormDirty', () => {
    const onFormDirty = vi.fn();
    const { ref, hook } = setup({ onFormDirty });

    expect(ref.current?.isDirty()).toBe(false);
    act(() => hook.result.current.setValue('client_id', 'abc', { shouldDirty: true }));

    expect(ref.current?.isDirty()).toBe(true);
    expect(onFormDirty).toHaveBeenLastCalledWith(true);
  });

  it('resets to the defaults without data', () => {
    const { ref, hook } = setup();

    act(() => hook.result.current.setValue('client_id', 'typed'));
    act(() => ref.current?.reset());

    expect(hook.result.current.getValues('client_id')).toBe('');
  });

  it('resets to the given data and makes it the new baseline', () => {
    const { ref, hook } = setup();

    act(() => ref.current?.reset({ ...defaults, client_id: 'saved' }));
    act(() => hook.result.current.setValue('client_id', 'typed'));
    act(() => ref.current?.reset());

    expect(hook.result.current.getValues('client_id')).toBe('saved');
  });

  it('uses custom getData and reset when provided', () => {
    const getData = vi.fn(() => ({ ...defaults, client_id: 'custom' }));
    const reset = vi.fn();
    const { ref } = setup({ getData, reset });

    expect(ref.current?.getData().client_id).toBe('custom');
    act(() => ref.current?.reset(defaults));

    expect(reset).toHaveBeenCalledWith(expect.anything(), defaults);
  });
});

describe('useStrategyConfigureForm validation mode', () => {
  it('validates on touch by default', () => {
    const { hook } = setup();

    expect(hook.result.current.control._options.mode).toBe('onTouched');
  });

  it('validates on submit when read only', () => {
    const { hook } = setup({ readOnly: true });

    expect(hook.result.current.control._options.mode).toBe('onSubmit');
  });
});

describe('parseStrategyConfigureValues', () => {
  it('returns the raw values when they do not pass the schema', () => {
    const raw = { ...defaults };

    expect(parseStrategyConfigureValues(schema, raw)).toBe(raw);
  });
});
