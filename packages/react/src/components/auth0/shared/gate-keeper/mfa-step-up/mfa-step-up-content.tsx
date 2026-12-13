/**
 * @module mfa-step-up-content
 * @internal
 */
import {
  MFA_STEP,
  type MfaStepUpError,
  type MfaStepUpMachine,
  type MfaStepUpSnapshot,
} from '@auth0/universal-components-core';
import { useEffect } from 'react';

import { AuthenticatorsList } from './authenticators-list';
import { ConfirmStep } from './confirm-step';
import { ContactStep, InstallStep, QrStep, RecoveryStep } from './enrollment-steps';
import { ActionRow } from './shared/action-row';
import {
  MfaButton,
  MfaDialogDescription,
  MfaDialogHeader,
  MfaDialogTitle,
} from './shared/dialog-elements';
import { StatusIcon, StatusMessage } from './shared/status-message';
import { VerifyForm } from './verify-form';

import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { useTranslator } from '@/hooks/shared/use-translator';
import { MFA_STATE } from '@/lib/constants/mfa-step-up-constants';
import { cn } from '@/lib/utils';
import type {
  MfaStepScreen,
  MfaStepScreenProps,
  MfaStepUpClasses,
} from '@/types/mfa-step-up-types';

/**
 * The first step: the factors the user can enroll, or the authenticators they can use.
 *
 * @param props - Screen props.
 * @param props.snapshot - The flow's snapshot.
 * @param props.machine - The flow's machine.
 * @param props.classes - The integrator's class overrides.
 * @returns The list step element.
 * @internal
 */
function ListStep({ snapshot, machine, classes }: MfaStepScreenProps) {
  const { t } = useTranslator('gate_keeper');
  const isChallenge = snapshot.options[0]?.kind === 'challenge';

  return (
    <>
      <MfaDialogHeader classes={classes}>
        <MfaDialogTitle classes={classes}>
          {isChallenge ? t('mfa.verify_title') : t('mfa.title')}
        </MfaDialogTitle>
        <MfaDialogDescription classes={classes}>
          {isChallenge ? t('mfa.choose_method') : t('mfa.subtitle')}
        </MfaDialogDescription>
      </MfaDialogHeader>
      {!isChallenge && <Separator />}
      <AuthenticatorsList classes={classes} snapshot={snapshot} machine={machine} />
    </>
  );
}

const BUILT_IN_SCREENS: Record<string, MfaStepScreen> = {
  [MFA_STEP.list]: ListStep,
  [MFA_STEP.install]: InstallStep,
  [MFA_STEP.contact]: ContactStep,
  [MFA_STEP.qr]: QrStep,
  [MFA_STEP.verify]: VerifyForm,
  [MFA_STEP.recovery]: RecoveryStep,
  [MFA_STEP.confirm]: ConfirmStep,
  [MFA_STEP.challenge]: VerifyForm,
  [MFA_STEP.newRecoveryCode]: RecoveryStep,
};

const BLOCKED_TEXTS: Partial<Record<string, { title?: string; message: string }>> = {
  no_authenticators: { message: 'mfa.no_authenticators' },
  unsupported_authenticators: {
    title: 'mfa.unsupported.title',
    message: 'mfa.unsupported.description',
  },
};

/**
 * @param props - Screen props.
 * @param props.snapshot - The flow's snapshot.
 * @param props.machine - The flow's machine.
 * @param props.classes - The integrator's class overrides.
 * @returns Blocked element.
 * @internal
 */
function BlockedStep({ snapshot, machine, classes }: MfaStepScreenProps) {
  const { t } = useTranslator('gate_keeper');
  const texts = BLOCKED_TEXTS[snapshot.reason ?? ''];

  return (
    <>
      <MfaDialogHeader classes={classes}>
        <MfaDialogTitle classes={classes}>
          {texts?.title ? t(texts.title) : t('mfa.title')}
        </MfaDialogTitle>
        {!texts?.title && (
          <MfaDialogDescription classes={classes}>{t('mfa.subtitle')}</MfaDialogDescription>
        )}
      </MfaDialogHeader>
      <p className={cn('text-sm text-muted-foreground', classes?.['MfaStepUp-message'])}>
        {t(texts?.message ?? 'fallback.description')}
      </p>
      <Separator />
      <ActionRow classes={classes}>
        <MfaButton
          classes={classes}
          variant="outline"
          onClick={() => machine.cancel()}
          aria-label={t('mfa.cancel')}
        >
          {t('mfa.cancel')}
        </MfaButton>
      </ActionRow>
    </>
  );
}

/**
 * @param props - Screen props.
 * @param props.classes - The integrator's class overrides.
 * @returns Verified element.
 * @internal
 */
function VerifiedStep({ classes }: MfaStepScreenProps) {
  const { t } = useTranslator('gate_keeper');

  return (
    <StatusMessage
      classes={classes}
      role="status"
      title={t('mfa.verified.title')}
      description={t('mfa.verified.description')}
    >
      <StatusIcon classes={classes} variant="success" />
    </StatusMessage>
  );
}

/**
 * @param props - Component props.
 * @param props.classes - The integrator's class overrides.
 * @returns Loading element.
 * @internal
 */
function LoadingStep({ classes }: { classes?: MfaStepUpClasses }) {
  const { t } = useTranslator('gate_keeper');

  return (
    <>
      <MfaDialogHeader classes={classes}>
        <MfaDialogTitle classes={classes}>{t('mfa.title')}</MfaDialogTitle>
        <MfaDialogDescription classes={classes}>{t('mfa.subtitle')}</MfaDialogDescription>
      </MfaDialogHeader>
      <div
        className={cn('flex items-center justify-center p-8', classes?.['MfaStepUp-loading'])}
        role="status"
        aria-live="polite"
      >
        <Spinner />
      </div>
    </>
  );
}

interface MfaStepUpContentProps {
  snapshot?: MfaStepUpSnapshot;
  machine?: MfaStepUpMachine;
  screens?: Partial<Record<string, MfaStepScreen>>;
  classes?: MfaStepUpClasses;
  onCancel?: (failure?: MfaStepUpError) => void;
}

/**
 * @param props - Component props.
 * @param props.snapshot - The flow's snapshot. Without it, the loading state shows.
 * @param props.machine - The flow's machine.
 * @param props.screens - Screens for added steps, or replacements for built-in ones and states.
 * @param props.classes - The integrator's class overrides.
 * @param props.onCancel - Called with the failure when the user closes a flow that cannot go on.
 * @returns The content of the dialog.
 * @internal
 */
export function MfaStepUpContent({
  snapshot,
  machine,
  screens,
  classes,
  onCancel,
}: MfaStepUpContentProps) {
  const step = snapshot?.step;
  const Screen = step ? (screens?.[step] ?? BUILT_IN_SCREENS[step]) : undefined;
  const isBlocked = snapshot?.status === 'blocked';
  const isVerified = snapshot?.hasVerified && snapshot.push?.phase !== 'approved';

  useEffect(() => {
    if (step && !Screen) console.warn(`MFA step-up: there is no screen for the step "${step}"`);
  }, [step, Screen]);

  if (!machine || !snapshot || snapshot.status === 'loading')
    return <LoadingStep classes={classes} />;

  if (isVerified) {
    const Verified = screens?.[MFA_STATE.verified] ?? VerifiedStep;
    return <Verified snapshot={snapshot} machine={machine} classes={classes} />;
  }

  if (isBlocked || !Screen) {
    const Blocked = screens?.[MFA_STATE.unavailable] ?? BlockedStep;
    const closable = {
      ...machine,
      cancel: () => (isBlocked ? onCancel?.(snapshot.failure) : machine.cancel()),
    };
    return <Blocked snapshot={snapshot} machine={closable} classes={classes} />;
  }

  return <Screen snapshot={snapshot} machine={machine} classes={classes} />;
}
