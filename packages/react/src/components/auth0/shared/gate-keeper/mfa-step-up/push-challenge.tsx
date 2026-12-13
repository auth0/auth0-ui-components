/** @internal */
import { Bell } from 'lucide-react';

import { ActionRow } from './shared/action-row';
import { MfaButton, MfaLink } from './shared/dialog-elements';
import { StatusIcon, StatusMessage } from './shared/status-message';

import { Spinner } from '@/components/ui/spinner';
import { useTranslator } from '@/hooks/shared/use-translator';
import { cn } from '@/lib/utils';
import type { MfaStepScreenProps } from '@/types/mfa-step-up-types';

/**
 * The push notification step of a challenge: waiting for the user to approve it on their device,
 * and what to do when they approved it, denied it, or let it expire.
 *
 * @param props - Component props.
 * @param props.snapshot - The flow's snapshot. Its `push` says which phase this is.
 * @param props.machine - The flow's machine.
 * @param props.classes - The integrator's class overrides.
 * @returns Push challenge element.
 * @internal
 */
export function PushChallenge({ snapshot, machine, classes }: MfaStepScreenProps) {
  const { t } = useTranslator('gate_keeper');
  const device = snapshot.selected?.authenticator?.name;
  const phase = snapshot.push?.phase ?? 'waiting';

  const anotherMethod = snapshot.canChooseAnotherFactor ? (
    <MfaButton
      classes={classes}
      type="button"
      variant="outline"
      onClick={machine.chooseAnotherFactor}
    >
      {t('mfa.challenge.use_another_method')}
    </MfaButton>
  ) : (
    <MfaButton classes={classes} type="button" variant="outline" onClick={machine.cancel}>
      {t('mfa.cancel')}
    </MfaButton>
  );

  if (phase === 'approved') {
    return (
      <StatusMessage
        classes={classes}
        role="status"
        title={t('mfa.challenge.push_approved_title')}
        description={t('mfa.challenge.push_approved_description')}
      >
        <StatusIcon classes={classes} variant="success" />
      </StatusMessage>
    );
  }

  if (phase === 'denied') {
    return (
      <div className="space-y-6">
        <StatusMessage
          classes={classes}
          role="alert"
          title={t('mfa.challenge.push_denied_title')}
          description={
            device
              ? t('mfa.challenge.push_denied_description', { device })
              : t('mfa.challenge.push_denied_description_generic')
          }
        >
          <StatusIcon classes={classes} variant="error" />
        </StatusMessage>
        <ActionRow classes={classes} className="justify-center">
          <MfaButton classes={classes} type="button" variant="primary" onClick={machine.resend}>
            {t('mfa.challenge.push_try_again')}
          </MfaButton>
          {anotherMethod}
        </ActionRow>
      </div>
    );
  }

  if (phase === 'expired') {
    return (
      <div className="space-y-6">
        <StatusMessage
          classes={classes}
          role="alert"
          title={t('mfa.challenge.push_expired_title')}
          description={t('mfa.challenge.push_expired_description')}
        >
          <StatusIcon classes={classes} variant="warning" />
        </StatusMessage>
        <ActionRow classes={classes} className="justify-center">
          <MfaButton classes={classes} type="button" variant="primary" onClick={machine.resend}>
            {t('mfa.challenge.push_resend')}
          </MfaButton>
          {anotherMethod}
        </ActionRow>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <StatusMessage
        classes={classes}
        title={t('mfa.challenge.push_waiting_title')}
        description={
          device
            ? t('mfa.challenge.push_waiting_description', { device })
            : t('mfa.challenge.push_waiting_description_generic')
        }
      />
      <div
        className={cn(
          'flex items-center justify-center gap-2 text-sm text-muted-foreground',
          classes?.['MfaStepUp-pushStatus'],
        )}
        role="status"
        aria-live="polite"
      >
        <Bell className="size-4" />
        {t('mfa.challenge.push_waiting_status')}
        <Spinner size="sm" colorScheme="muted" />
      </div>
      <p className="text-center text-sm text-muted-foreground">
        {t('mfa.challenge.push_not_received')}{' '}
        <MfaLink classes={classes} onClick={machine.resend} className="text-sm">
          {t('mfa.challenge.push_resend')}
        </MfaLink>{' '}
        ·{' '}
        <MfaLink classes={classes} onClick={machine.switchToCode} className="text-sm">
          {t('mfa.challenge.push_enter_code')}
        </MfaLink>
      </p>
      <ActionRow classes={classes} className="justify-center">
        <MfaButton classes={classes} type="button" variant="outline" onClick={machine.cancel}>
          {t('mfa.cancel')}
        </MfaButton>
      </ActionRow>
    </div>
  );
}
