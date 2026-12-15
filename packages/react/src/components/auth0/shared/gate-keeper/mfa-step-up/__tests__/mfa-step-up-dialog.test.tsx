import {
  withMfaStepUp,
  mfaStepUpStore,
  type MfaAuthenticator,
  type MfaRequiredError,
} from '@auth0/universal-components-core';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  MfaStepUpDialog,
  MfaStepUpView,
} from '@/components/auth0/shared/gate-keeper/mfa-step-up/mfa-step-up-dialog';
import { MFA_STATE } from '@/lib/constants/mfa-step-up-constants';
import {
  createMockCoreClient,
  createMockMfaApiClient,
} from '@/tests/utils/__mocks__/core/core-client.mocks';
import {
  createMockFacts,
  createMockSnapshot,
  createMockStepUpMachine,
  keepEveryStep,
  mockMfaRequiredError,
} from '@/tests/utils/__mocks__/shared/mfa-step-up.mocks';
import { renderWithProviders } from '@/tests/utils/test-provider';
import type { MfaStepScreenProps, MfaStepUpSettings } from '@/types/mfa-step-up-types';

const recoveryCode: MfaAuthenticator = {
  id: 'rc-1',
  authenticatorType: 'recovery-code',
  active: true,
};

describe('MfaStepUpDialog', () => {
  let apiClient: ReturnType<typeof createMockMfaApiClient>;

  beforeEach(() => {
    apiClient = createMockMfaApiClient();
    vi.mocked(apiClient.getAuthenticators).mockResolvedValue([recoveryCode]);
    vi.mocked(apiClient.verify).mockResolvedValue({ access_token: 'token' });
  });

  afterEach(() => {
    mfaStepUpStore.getSnapshot()?.cancel();
  });

  const renderHost = (settings?: MfaStepUpSettings, approvedDelayMs = 0) =>
    renderWithProviders(
      <MfaStepUpDialog settings={{ ...settings, flow: keepEveryStep(settings?.flow) }} />,
      {
        coreClient: createMockCoreClient(undefined, apiClient, {
          verifiedDelayMs: approvedDelayMs,
        }),
      },
    );

  const open = (error: MfaRequiredError = mockMfaRequiredError) => {
    let outcome: Promise<unknown>;
    act(() => {
      outcome = mfaStepUpStore.request(error).then(
        () => 'done',
        (failure: unknown) => failure,
      );
    });
    return outcome!;
  };

  const passMfa = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(await screen.findByRole('radio', { name: /mfa.method.recovery/ }));
    await user.click(screen.getByRole('button', { name: 'mfa.continue' }));
    await user.click(await screen.findByRole('button', { name: 'mfa.confirm.verify_selected' }));
    await user.type(await screen.findByRole('textbox'), 'ABCD-1234');
    await user.click(screen.getByRole('button', { name: 'mfa.verify_button' }));
  };

  it('shows nothing while no step-up is open', () => {
    renderHost();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('completes, not cancels, when the user closes the dialog after they passed MFA', async () => {
    const user = userEvent.setup();
    renderHost(undefined, 60_000);
    const outcome = open();
    await passMfa(user);
    await screen.findByText('mfa.verified.title');

    await user.keyboard('{Escape}');

    expect(await outcome).toBe('done');
  });

  it('opens for a step-up, and settles it as done once the user passed MFA', async () => {
    const user = userEvent.setup();
    renderHost();
    const outcome = open();

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await passMfa(user);

    expect(await outcome).toBe('done');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(apiClient.verify).toHaveBeenCalledWith(
      expect.objectContaining({ recoveryCode: 'ABCD-1234' }),
    );
  });

  it('fails the caller with a cancelled error carrying its own error when the user presses Escape', async () => {
    const user = userEvent.setup();
    renderHost();
    const outcome = open();
    await screen.findByRole('dialog');

    await user.keyboard('{Escape}');

    expect(await outcome).toMatchObject({ code: 'cancelled', cause: mockMfaRequiredError });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('fails the caller with the cancelled error when the user presses Cancel', async () => {
    const user = userEvent.setup();
    renderHost();
    const outcome = open();

    await user.click(await screen.findByRole('button', { name: 'mfa.cancel' }));

    expect(await outcome).toMatchObject({ code: 'cancelled' });
  });

  it('fails the caller with the real reason, once the user closes the message, when the service is down', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.getAuthenticators).mockRejectedValue(
      Object.assign(new Error('Bad Request'), {
        status: 400,
        data: { error: 'unknown_error', error_description: 'fetch failed' },
      }),
    );
    renderHost();

    const outcome = open();
    await user.click(await screen.findByRole('button', { name: 'mfa.cancel' }));

    expect(await outcome).toMatchObject({ code: 'unavailable' });
  });

  it('shows one dialog for callers that fail together, and settles all of them', async () => {
    const user = userEvent.setup();
    renderHost();
    const first = open();
    const second = open({ ...mockMfaRequiredError, mfa_token: 'another-token' });

    await screen.findByRole('dialog');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    await passMfa(user);

    expect(await Promise.all([first, second])).toEqual(['done', 'done']);
  });

  describe('a call wrapped in withMfaStepUp', () => {
    it('returns the result of the second try, after the user passed MFA in the dialog', async () => {
      const user = userEvent.setup();
      renderHost();
      const call = vi
        .fn<() => Promise<string>>()
        .mockRejectedValueOnce({ response: { status: 403, data: mockMfaRequiredError } })
        .mockResolvedValueOnce('orders');

      const result = withMfaStepUp(call);
      await passMfa(user);

      expect(await result).toBe('orders');
      expect(call).toHaveBeenCalledTimes(2);
    });

    it('rejects with a cancelled error, and does not call again, when the user cancels', async () => {
      const user = userEvent.setup();
      renderHost();
      const call = vi
        .fn<() => Promise<unknown>>()
        .mockRejectedValue({ response: { status: 403, data: mockMfaRequiredError } });

      const result = withMfaStepUp(call).catch((error: unknown) => error);
      await user.click(await screen.findByRole('button', { name: 'mfa.cancel' }));

      expect(await result).toMatchObject({ code: 'cancelled' });
      expect(call).toHaveBeenCalledTimes(1);
    });
  });

  describe('with the integrator’s settings', () => {
    it('shows the screen that replaces a built-in one', async () => {
      renderHost({ screens: { list: () => <p>my own list</p> } });
      void open();

      expect(await screen.findByText('my own list')).toBeInTheDocument();
    });

    it('shows the screen of an added step after MFA', async () => {
      const user = userEvent.setup();
      renderHost({
        flow: { add: [{ id: 'consent' }] },
        screens: { consent: () => <p>accept the terms</p> },
      });
      void open();

      await passMfa(user);

      expect(await screen.findByText('accept the terms')).toBeInTheDocument();
    });

    it('aligns the buttons, and adds the class of the dialog', async () => {
      renderHost({ actionsAlign: 'center', classes: { 'MfaStepUp-dialogContent': 'x-dialog' } });
      void open();

      expect(await screen.findByRole('dialog')).toHaveClass('x-dialog');
      expect(document.querySelector('[data-actions-align="center"]')).not.toBeNull();
    });
  });
});

const challengeOptions = [
  {
    id: 'challenge:otp-1',
    kind: 'challenge' as const,
    factor: 'otp',
    authenticator: { id: 'otp-1', authenticatorType: 'otp' as const },
  },
];

describe('MfaStepUpView', () => {
  it('shows the step of the snapshot it is given, and starts nothing', async () => {
    const machine = createMockStepUpMachine();
    renderWithProviders(
      <MfaStepUpView
        machine={machine}
        snapshot={createMockSnapshot({
          step: 'challenge',
          options: challengeOptions,
          selected: challengeOptions[0],
          facts: createMockFacts({ mode: 'challenge', factor: 'otp', optionCount: 1 }),
        })}
      />,
    );

    expect(await screen.findByText('mfa.challenge.otp_title')).toBeInTheDocument();
    expect(machine.start).not.toHaveBeenCalled();
  });

  it('calls the machine it is given when the user acts', async () => {
    const machine = createMockStepUpMachine();
    const user = userEvent.setup();
    renderWithProviders(
      <MfaStepUpView
        machine={machine}
        snapshot={createMockSnapshot({
          step: 'challenge',
          options: challengeOptions,
          selected: challengeOptions[0],
          facts: createMockFacts({ mode: 'challenge', factor: 'otp', optionCount: 1 }),
        })}
      />,
    );

    await user.click(await screen.findByRole('button', { name: 'mfa.cancel' }));

    expect(machine.cancel).toHaveBeenCalledTimes(1);
  });

  it('shows that the verification is complete once a code was accepted', async () => {
    renderWithProviders(
      <MfaStepUpView
        machine={createMockStepUpMachine()}
        snapshot={createMockSnapshot({
          status: 'done',
          hasVerified: true,
          step: 'challenge',
          options: challengeOptions,
          selected: challengeOptions[0],
          facts: createMockFacts({ mode: 'challenge', factor: 'otp', optionCount: 1 }),
        })}
      />,
    );

    expect(await screen.findByText('mfa.verified.title')).toBeInTheDocument();
  });

  it('shows that the verification is complete while the flow is about to end', async () => {
    renderWithProviders(
      <MfaStepUpView
        machine={createMockStepUpMachine()}
        snapshot={createMockSnapshot({
          hasVerified: true,
          step: 'challenge',
          options: challengeOptions,
          selected: challengeOptions[0],
          facts: createMockFacts({ mode: 'challenge', factor: 'otp', optionCount: 1 }),
        })}
      />,
    );

    expect(await screen.findByText('mfa.verified.title')).toBeInTheDocument();
  });

  it('keeps the approved screen of a push that is done, instead of a second one', async () => {
    renderWithProviders(
      <MfaStepUpView
        machine={createMockStepUpMachine()}
        snapshot={createMockSnapshot({
          status: 'done',
          hasVerified: true,
          step: 'challenge',
          selected: challengeOptions[0],
          facts: createMockFacts({ mode: 'challenge', factor: 'push', optionCount: 1 }),
          push: { mode: 'push', phase: 'approved', canApprove: true },
        })}
      />,
    );

    expect(await screen.findByText('mfa.challenge.push_approved_title')).toBeInTheDocument();
    expect(screen.queryByText('mfa.verified.title')).not.toBeInTheDocument();
  });

  it('shows the loading state without a snapshot', async () => {
    renderWithProviders(<MfaStepUpView />);

    expect(await screen.findByRole('status')).toBeInTheDocument();
  });

  it('shows why the flow cannot go on, and tells onClose when the user closes it', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <MfaStepUpView
        machine={createMockStepUpMachine()}
        onClose={onClose}
        snapshot={createMockSnapshot({ status: 'blocked', reason: 'no_authenticators' })}
      />,
    );

    expect(await screen.findByText('mfa.no_authenticators')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'mfa.cancel' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('says that security keys and passkeys are not supported, when that is all the user has', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <MfaStepUpView
        machine={createMockStepUpMachine()}
        onClose={onClose}
        snapshot={createMockSnapshot({
          status: 'blocked',
          reason: 'unsupported_authenticators',
        })}
      />,
    );

    expect(await screen.findByText('mfa.unsupported.title')).toBeInTheDocument();
    expect(screen.getByText('mfa.unsupported.description')).toBeInTheDocument();
    expect(screen.queryByText('mfa.no_authenticators')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'mfa.cancel' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the integrator’s screen in place of the verified one', async () => {
    const Verified = () => <p>Thanks, all done</p>;
    renderWithProviders(
      <MfaStepUpView
        machine={createMockStepUpMachine()}
        settings={{ screens: { [MFA_STATE.verified]: Verified } }}
        snapshot={createMockSnapshot({ status: 'active', hasVerified: true })}
      />,
    );

    expect(await screen.findByText('Thanks, all done')).toBeInTheDocument();
    expect(screen.queryByText('mfa.verified.title')).not.toBeInTheDocument();
  });

  it('shows the integrator’s screen in place of the blocked one, and its cancel tells onClose why', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    const Blocked = ({ snapshot, machine }: MfaStepScreenProps) => (
      <button onClick={machine.cancel}>Close {snapshot.reason}</button>
    );
    renderWithProviders(
      <MfaStepUpView
        machine={createMockStepUpMachine()}
        onClose={onClose}
        settings={{ screens: { [MFA_STATE.unavailable]: Blocked } }}
        snapshot={createMockSnapshot({ status: 'blocked', reason: 'no_authenticators' })}
      />,
    );

    await user.click(await screen.findByRole('button', { name: 'Close no_authenticators' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('mfa.no_authenticators')).not.toBeInTheDocument();
  });

  it('tells onClose when the dialog is dismissed with Escape', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <MfaStepUpView
        machine={createMockStepUpMachine()}
        onClose={onClose}
        snapshot={createMockSnapshot({ step: 'list', options: challengeOptions })}
      />,
    );
    await screen.findByRole('dialog');

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('uses the screens and the dialog class from the settings', async () => {
    renderWithProviders(
      <MfaStepUpView
        machine={createMockStepUpMachine()}
        settings={{
          screens: { terms: () => <p>my terms</p> },
          classes: { 'MfaStepUp-dialogContent': 'x-dialog' },
        }}
        snapshot={createMockSnapshot({ step: 'terms' })}
      />,
    );

    expect(await screen.findByText('my terms')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveClass('x-dialog');
  });
});
