/** @internal */
import {
  mfaStepUpStore,
  type MfaStepUpError,
  type MfaStepUpRequest,
} from '@auth0/universal-components-core';
import { useEffect } from 'react';

import { MfaStepUpContent } from './mfa-step-up-content';

import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useMfaStepUp } from '@/hooks/shared/use-mfa-step-up';
import { cn } from '@/lib/utils';
import { useSyncExternalStore } from '@/lib/utils/use-sync-external-store-compat';
import type { MfaStepUpSettings, MfaStepUpViewProps } from '@/types/mfa-step-up-types';

const getNoRequest = () => undefined;

/**
 * The one MFA step-up dialog of the app. It shows the step-up that is open, whoever asked for it:
 * a component of this library, or a call wrapped in `withMfaStepUp`.
 *
 * @param props - Component props.
 * @param props.settings - The integrator's customization of the dialog.
 * @returns The dialog while a step-up is open, nothing otherwise.
 * @internal
 */
export function MfaStepUpDialog({ settings }: { settings?: MfaStepUpSettings }) {
  const request = useSyncExternalStore(
    mfaStepUpStore.subscribe,
    mfaStepUpStore.getSnapshot,
    getNoRequest,
  );

  return request ? <MfaStepUpFlow request={request} settings={settings} /> : null;
}

/**
 * Runs the flow of one open step-up, and settles the request when it ends. It exists apart from the
 * dialog so that nothing runs on a page where no step-up is open.
 *
 * @param props - Component props.
 * @param props.request - The open step-up.
 * @param props.settings - The integrator's customization of the dialog.
 * @returns The dialog for the step-up.
 * @internal
 */
function MfaStepUpFlow({
  request,
  settings,
}: {
  request: MfaStepUpRequest;
  settings?: MfaStepUpSettings;
}) {
  const { machine, snapshot } = useMfaStepUp({ error: request.error, flow: settings?.flow });

  const status = snapshot?.status;
  const reason = snapshot?.reason;
  useEffect(() => {
    if (status === 'done') request.complete();
    if (status === 'cancelled' && reason !== 'disposed') request.cancel();
  }, [status, reason, request]);

  // Once the user passed MFA, closing the dialog early only skips the wait. It is no cancel.
  const close = (failure?: MfaStepUpError) =>
    snapshot?.hasVerified ? request.complete() : request.cancel(failure);

  return (
    <MfaStepUpView snapshot={snapshot} machine={machine} settings={settings} onClose={close} />
  );
}

/**
 * MfaStepUpView — Presentational component. The dialog for a snapshot and a machine it is given. It
 * starts no flow and calls no API, so it can show any step with mock data.
 *
 * @param props - {@link MfaStepUpViewProps}
 * @param props.snapshot - The state of the flow.
 * @param props.machine - What the buttons of the screen call.
 * @param props.settings - The integrator's customization of the dialog.
 * @param props.onClose - Called when the user closes the dialog.
 * @returns MFA step-up view element.
 * @internal
 */
export function MfaStepUpView({ snapshot, machine, settings, onClose }: MfaStepUpViewProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose?.()}>
      <DialogContent
        className={cn(
          'max-h-[calc(100dvh-2rem)] overflow-y-auto',
          settings?.classes?.['MfaStepUp-dialogContent'],
        )}
      >
        <div className="group/mfa contents" data-actions-align={settings?.actionsAlign ?? 'right'}>
          <MfaStepUpContent
            snapshot={snapshot}
            machine={machine}
            screens={settings?.screens}
            classes={settings?.classes}
            onCancel={onClose}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
