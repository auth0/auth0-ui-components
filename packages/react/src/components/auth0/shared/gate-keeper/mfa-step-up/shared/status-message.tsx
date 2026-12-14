/** @internal */
import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';

import { MfaDialogDescription, MfaDialogHeader, MfaDialogTitle } from './dialog-elements';

import { cn } from '@/lib/utils';
import type { MfaStepUpClasses } from '@/types/mfa-step-up-types';

export type StatusVariant = 'success' | 'error' | 'warning';

const STATUS_ICONS: Record<
  StatusVariant,
  { icon: ComponentType<{ className?: string }>; className: string }
> = {
  success: { icon: CircleCheck, className: 'bg-success/15 text-success-foreground' },
  error: { icon: CircleAlert, className: 'bg-destructive/15 text-destructive-foreground' },
  warning: { icon: TriangleAlert, className: 'bg-warning/15 text-warning-foreground' },
};

/**
 * @param props - Component props.
 * @param props.variant - Whether the icon stands for a success, an error or a warning.
 * @param props.classes - The integrator's class overrides.
 * @returns A round icon.
 * @internal
 */
export function StatusIcon({
  variant,
  classes,
}: {
  variant: StatusVariant;
  classes?: MfaStepUpClasses;
}) {
  const { icon: Icon, className } = STATUS_ICONS[variant];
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
 * @param props.children - The icon shown above the title.
 * @param props.role - Makes screen readers announce the message when it appears: `alert` for a failure, `status` otherwise.
 * @param props.classes - The integrator's class overrides.
 * @returns A centered message.
 * @internal
 */
export function StatusMessage({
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
