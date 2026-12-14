/**
 * Section header with actions.
 * @module header
 * @internal
 */

import type { ActionButton as CoreActionButton } from '@auth0/universal-components-core';
import type { LucideIcon } from 'lucide-react';
import { ArrowLeft } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useId } from '@/lib/utils/use-id-compat';

export interface TooltipProps {
  content: React.ReactNode | string;
}

export interface WithTooltipProps {
  trigger: React.ReactNode | string;
  tooltip: TooltipProps;
  focusable?: boolean;
}

export interface BaseActionProps extends Omit<CoreActionButton, 'icon' | 'onClick'> {
  icon?: LucideIcon;
  className?: string;
  hidden?: boolean;
  tooltip?: TooltipProps;
}

export interface ButtonActionProps extends BaseActionProps {
  type: 'button';
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  description?: string;
}

export interface SwitchActionProps extends Omit<BaseActionProps, 'type' | 'label'> {
  type: 'switch';
  checked?: boolean;
  onCheckedChange: (checked: boolean) => void;
  'aria-label'?: string;
  /** Announced with the switch, e.g. why it is disabled. */
  description?: string;
}

export type ActionProps = ButtonActionProps | SwitchActionProps;

export interface HeaderProps {
  title?: string;
  titleRef?: React.Ref<HTMLHeadingElement>;
  description?: string;
  backButton?: {
    text?: string;
    icon?: LucideIcon;
    disabled?: boolean;
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  };
  actions?: ActionProps[];
  isLoading?: boolean;
  className?: string;
}

const WithTooltip: React.FC<WithTooltipProps> = ({ trigger, tooltip, focusable = false }) => (
  <>
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          tabIndex={focusable ? 0 : undefined}
          className={cn(
            focusable && 'rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring',
          )}
        >
          {trigger}
        </div>
      </TooltipTrigger>
      <TooltipContent>{tooltip.content}</TooltipContent>
    </Tooltip>
  </>
);

const ButtonAction: React.FC<ButtonActionProps> = ({
  icon: Icon,
  className,
  label,
  onClick,
  disabled,
  variant,
  size,
  description,
}) => {
  const descriptionId = useId();

  return (
    <>
      <Button
        onClick={onClick}
        disabled={disabled}
        variant={variant}
        size={size}
        className={cn('flex items-center gap-2 w-full sm:w-auto sm:min-w-fit', className)}
        aria-label={label}
        aria-describedby={description ? descriptionId : undefined}
      >
        {Icon && <Icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />}
        <span className="truncate">{label}</span>
      </Button>
      {description && (
        <span id={descriptionId} className="sr-only">
          {description}
        </span>
      )}
    </>
  );
};

const SwitchAction: React.FC<SwitchActionProps> = ({
  className,
  'aria-label': ariaLabel,
  description,
  checked,
  onCheckedChange,
  disabled,
}) => {
  const descriptionId = useId();

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-describedby={description ? descriptionId : undefined}
      />
      {description && (
        <span id={descriptionId} className="sr-only">
          {description}
        </span>
      )}
    </div>
  );
};

export const Header = React.forwardRef<
  HTMLDivElement,
  HeaderProps & React.HTMLAttributes<HTMLDivElement>
>(({ title, titleRef, description, backButton, actions, isLoading, className, ...props }, ref) => {
  const BackIcon = backButton?.icon || ArrowLeft;

  const renderAction = (action: ActionProps, index: number) => {
    const key = `action-${index}`;
    if (isLoading) {
      return <Spinner key={`spinner-${key}`} className="w-4 h-4" />;
    }
    if (action.hidden) {
      return null;
    }
    const actionElement =
      action.type === 'switch' ? (
        <SwitchAction key={key} {...action} />
      ) : (
        <ButtonAction key={key} {...action} />
      );
    if (action.tooltip) {
      return (
        <WithTooltip
          key={`tooltip-${key}`}
          trigger={actionElement}
          tooltip={action.tooltip}
          focusable={
            (action.type === 'switch' || (action.type === 'button' && !!action.description)) &&
            !!action.disabled
          }
        />
      );
    }
    return actionElement;
  };

  return (
    <div
      ref={ref}
      className={cn('w-full mb-8', className)}
      role="banner"
      aria-label={title ? `${title} header` : 'Header'}
      {...props}
    >
      {backButton && (
        <Button
          variant="link"
          onClick={backButton.onClick}
          disabled={backButton.disabled}
          size="default"
          className="flex items-center text-sm mb-3"
          aria-label={backButton.text || 'Go back'}
        >
          <BackIcon className="h-4 w-4" aria-hidden="true" />
          {backButton.text && <span>{backButton.text}</span>}
        </Button>
      )}

      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col min-w-0 flex-1">
          {title && (
            <h1
              ref={titleRef}
              tabIndex={titleRef ? -1 : undefined}
              className={cn(
                'text-primary font-bold leading-tight break-words text-left text-page-header mb-0',
                titleRef && 'outline-none',
              )}
            >
              {title}
            </h1>
          )}
          {description && (
            <p
              className={cn(
                'text-muted-foreground leading-relaxed break-words text-left text-page-description mt-2',
              )}
            >
              {description}
            </p>
          )}
        </div>

        {actions && actions.length > 0 && (
          <div className="flex-shrink-0 flex items-start gap-2 mt-1">
            {actions.map(renderAction)}
          </div>
        )}
      </div>
    </div>
  );
});

Header.displayName = 'Header';
