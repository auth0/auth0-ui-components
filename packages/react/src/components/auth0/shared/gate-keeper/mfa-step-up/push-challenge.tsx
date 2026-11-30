/** @internal */
import type { MfaPushPhase } from '@auth0/universal-components-core';
import { Bell, CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';

import { ActionRow } from './elements/action-row';
import {
  MfaButton,
  MfaDialogDescription,
  MfaDialogHeader,
  MfaDialogTitle,
  MfaLink,
} from './elements/dialog-elements';

import { Spinner } from '@/components/ui/spinner';
import { useTranslator } from '@/hooks/shared/use-translator';
import { cn } from '@/lib/utils';
import type { MfaStepScreenProps, MfaStepUpClasses } from '@/types/mfa-step-up-types';

const PHASE_ICONS: Record<
  Exclude<MfaPushPhase, 'waiting'>,
  { icon: ComponentType<{ className?: string }>; className: string }
> = {
  approved: { icon: CircleCheck, className: 'bg-success/15 text-success-foreground' },
  denied: { icon: CircleAlert, className: 'bg-destructive/15 text-destructive-foreground' },
  expired: { icon: TriangleAlert, className: 'bg-warning/15 text-warning-foreground' },
};

/**
 * @param props - Component props.
 * @param props.phase - Which answer to a push the icon stands for.
 * @returns A round icon.
 * @internal
 */
function PhaseIcon({
  phase,
  classes,
}: {
  phase: Exclude<MfaPushPhase, 'waiting'>;
  classes?: MfaStepUpClasses;
}) {
  const { icon: Icon, className } = PHASE_ICONS[phase];
  return (
    <span
      className={cn(
        'mx-auto flex size-12 items-center justify-center rounded-full',
        className,
        classes?.['MfaStepUp-statusIcon'],
      )}
    >
      <Icon className="size-6" />
    </span>
  );
}

/**
 * @param props - Component props.
 * @param props.title - What the dialog is about.
 * @param props.description - Why, in a sentence.
 * @param props.children - What the user can do.
 * @param props.role - Makes screen readers announce the message when it appears: `alert` for a failure, `status` otherwise.
 * @returns A centered message.
 * @internal
 */
function PushMessage({
  title,
  description,
  children,
  role,
  classes,
}: {
  title: string;
  description: string;
  children?: ReactNode;
  role?: 'alert' | 'status';
  classes?: MfaStepUpClasses;
}) {
  return (
    <div className="space-y-6 text-center" role={role}>
      <MfaDialogHeader classes={classes} className="items-center text-center">
        {children}
        <MfaDialogTitle classes={classes}>{title}</MfaDialogTitle>
        <MfaDialogDescription classes={classes}>{description}</MfaDialogDescription>
      </MfaDialogHeader>
    </div>
  );
}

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
      <PushMessage
        classes={classes}
        role="status"
        title={t('mfa.challenge.push_approved_title')}
        description={t('mfa.challenge.push_approved_description')}
      >
        <PhaseIcon classes={classes} phase="approved" />
      </PushMessage>
    );
  }

  if (phase === 'denied') {
    return (
      <div className="space-y-6">
        <PushMessage
          classes={classes}
          role="alert"
          title={t('mfa.challenge.push_denied_title')}
          description={
            device
              ? t('mfa.challenge.push_denied_description', { device })
              : t('mfa.challenge.push_denied_description_generic')
          }
        >
          <PhaseIcon classes={classes} phase="denied" />
        </PushMessage>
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
        <PushMessage
          classes={classes}
          role="alert"
          title={t('mfa.challenge.push_expired_title')}
          description={t('mfa.challenge.push_expired_description')}
        >
          <PhaseIcon classes={classes} phase="expired" />
        </PushMessage>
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
      <PushMessage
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
