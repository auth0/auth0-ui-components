/**
 * The content of the MFA step-up dialog: the screen of the current step, or what shows while the
 * flow loads, when the user passed, or when it cannot go on.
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
 * What the dialog shows when the flow cannot go on, with a way out.
 *
 * @param props - Component props.
 * @param props.title - What went wrong, when it is more than "MFA is unavailable".
 * @param props.message - Why the flow cannot go on.
 * @param props.onCancel - Closes the dialog.
 * @returns Unavailable element.
 * @internal
 */
function Unavailable({
  title,
  message,
  onCancel,
  classes,
}: {
  title?: string;
  message: string;
  onCancel: () => void;
  classes?: MfaStepUpClasses;
}) {
  const { t } = useTranslator('gate_keeper');

  return (
    <>
      <MfaDialogHeader classes={classes}>
        <MfaDialogTitle classes={classes}>{title ?? t('mfa.title')}</MfaDialogTitle>
        {!title && (
          <MfaDialogDescription classes={classes}>{t('mfa.subtitle')}</MfaDialogDescription>
        )}
      </MfaDialogHeader>
      <p className={cn('text-sm text-muted-foreground', classes?.['MfaStepUp-message'])}>
        {message}
      </p>
      <Separator />
      <ActionRow classes={classes}>
        <MfaButton
          classes={classes}
          variant="outline"
          onClick={onCancel}
          aria-label={t('mfa.cancel')}
        >
          {t('mfa.cancel')}
        </MfaButton>
      </ActionRow>
    </>
  );
}

/**
 * What the dialog shows once the user passed MFA with a code, before it closes. A push shows its
 * own approved screen instead.
 *
 * @param props - Component props.
 * @param props.classes - The integrator's class overrides.
 * @returns Verified element.
 * @internal
 */
function VerifiedStep({ classes }: { classes?: MfaStepUpClasses }) {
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

interface MfaStepUpContentProps {
  snapshot?: MfaStepUpSnapshot;
  machine?: MfaStepUpMachine;
  screens?: Partial<Record<string, MfaStepScreen>>;
  classes?: MfaStepUpClasses;
  onCancel?: (failure?: MfaStepUpError) => void;
}

/**
 * The screen of the current step, or what shows while the flow loads, when the user passed, or when
 * it cannot go on.
 *
 * @param props - Component props.
 * @param props.snapshot - The flow's snapshot. Without it, the loading state shows.
 * @param props.machine - The flow's machine.
 * @param props.screens - Screens for added steps, or replacements for built-in ones.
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
  const { t } = useTranslator('gate_keeper');
  const step = snapshot?.step;
  const Screen = step ? (screens?.[step] ?? BUILT_IN_SCREENS[step]) : undefined;

  useEffect(() => {
    if (step && !Screen) console.warn(`MFA step-up: there is no screen for the step "${step}"`);
  }, [step, Screen]);

  if (!machine || !snapshot || snapshot.status === 'loading') {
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

  // A push that was approved shows its own screen, which says so. Every other way of passing ends
  // on the verified screen.
  if (snapshot.hasVerified && snapshot.push?.phase !== 'approved') {
    return <VerifiedStep classes={classes} />;
  }

  if (snapshot.status === 'blocked') {
    const texts = BLOCKED_TEXTS[snapshot.reason ?? ''];

    return (
      <Unavailable
        classes={classes}
        title={texts?.title && t(texts.title)}
        message={t(texts?.message ?? 'fallback.description')}
        onCancel={() => onCancel?.(snapshot.failure)}
      />
    );
  }

  if (!Screen) {
    return (
      <Unavailable
        classes={classes}
        message={t('fallback.description')}
        onCancel={() => machine.cancel()}
      />
    );
  }
  return <Screen snapshot={snapshot} machine={machine} classes={classes} />;
}
