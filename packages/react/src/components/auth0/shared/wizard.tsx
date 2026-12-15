/**
 * Multi-step wizard component.
 * @module wizard
 * @internal
 */

'use client';

import * as React from 'react';

import { FormActions } from '@/components/auth0/shared/form-actions';
import { WizardStepper } from '@/components/auth0/shared/wizard-stepper';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export interface StepFormActions {
  showPrevious?: boolean;
  showNext?: boolean;
  onPreviousAction?: (stepId: string) => Promise<boolean> | boolean;
  onNextAction?: (stepId: string) => Promise<boolean> | boolean;
}

export interface WizardStep {
  id: string;
  title: string;
  description?: string;
  /** Called as a plain function, not rendered as a component, so it must not use hooks. */
  content: (props: StepProps) => React.ReactNode;
  actions?: StepFormActions;
}

export interface StepProps {
  onPrevious?: () => void;
  onNext?: () => void;
  isLoading?: boolean;
}

export interface FormActionLabels {
  nextButtonLabel?: string;
  previousButtonLabel?: string;
  completeButtonLabel?: string;
}

export interface WizardProps {
  steps: WizardStep[];
  initialStep?: number;
  onComplete?: () => Promise<void> | void;
  className?: string;
  formActionLabels?: FormActionLabels;
  hideStepperNumbers?: boolean;
  isLoading?: boolean;
  allowStepNavigation?: boolean;
}

/**
 * Multi-step wizard component.
 * @param props - Component props.
 * @param props.steps - Array of wizard steps
 * @param props.initialStep - Initial step index
 * @param props.onComplete - Callback fired when the operation completes
 * @param props.className - Optional CSS class name for styling
 * @param props.formActionLabels - Labels for form action buttons
 * @param props.hideStepperNumbers - Whether to hide step numbers
 * @param props.isLoading - Whether the component is in a loading state
 * @param props.allowStepNavigation - Whether step navigation is allowed
 * @returns JSX element
 */
function Wizard({
  steps,
  initialStep = 0,
  onComplete,
  className,
  formActionLabels,
  hideStepperNumbers = false,
  isLoading = false,
  allowStepNavigation = true,
}: WizardProps) {
  const [activeStep, setActiveStep] = React.useState(initialStep);

  const currentStepConfig = steps[activeStep];
  const isFirstStep = activeStep === 0;
  const isLastStep = activeStep === steps.length - 1;

  const handleNext = React.useCallback(async () => {
    if (isLoading) return;

    const step = steps[activeStep];

    if (step?.actions?.onNextAction) {
      const canProceed = await step.actions.onNextAction(step.id);
      if (!canProceed) {
        return;
      }
    }

    if (isLastStep) {
      await onComplete?.();
    } else {
      setActiveStep((prev) => prev + 1);
    }
  }, [activeStep, isLastStep, steps, onComplete, isLoading]);

  const handlePrevious = React.useCallback(async () => {
    if (isFirstStep) return;

    const step = steps[activeStep];

    if (step?.actions?.onPreviousAction) {
      const canProceed = await step.actions.onPreviousAction(step.id);
      if (!canProceed) {
        return;
      }
    }

    setActiveStep((prev) => prev - 1);
  }, [activeStep, isFirstStep, steps]);

  const handleStepClick = React.useCallback(
    async (stepIndex: number) => {
      if (isLoading || !allowStepNavigation) return;

      // Only allow navigation to previous steps or the current step
      if (stepIndex > activeStep) return;

      setActiveStep(stepIndex);
    },
    [activeStep, isLoading, allowStepNavigation],
  );

  const renderCurrentStep = currentStepConfig?.content;
  const showPrevious = currentStepConfig?.actions?.showPrevious !== false && !isFirstStep;
  const showNext = currentStepConfig?.actions?.showNext ?? true;

  const labels = {
    nextButtonLabel: 'Next',
    previousButtonLabel: 'Previous',
    completeButtonLabel: 'Submit',
    ...formActionLabels,
  };

  return (
    <div className={cn('space-y-6', className)}>
      <WizardStepper
        steps={steps}
        currentStep={activeStep}
        hideNumbers={hideStepperNumbers}
        onStepClick={allowStepNavigation ? handleStepClick : undefined}
      />

      <Card>
        <CardContent className="relative">
          {isLoading && (
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
              <Spinner />
            </div>
          )}
          <div className={cn(isLoading && 'opacity-50 pointer-events-none')}>
            {renderCurrentStep
              ? renderCurrentStep({
                  onNext: handleNext,
                  onPrevious: handlePrevious,
                  isLoading,
                })
              : null}
          </div>
        </CardContent>
      </Card>

      <FormActions
        isLoading={isLoading}
        showPrevious={showPrevious}
        showNext={showNext}
        showUnsavedChanges={false}
        nextAction={{
          type: 'button',
          label: isLastStep ? labels.completeButtonLabel : labels.nextButtonLabel,
          variant: 'primary',
          onClick: handleNext,
        }}
        previousAction={{
          type: 'button',
          label: labels.previousButtonLabel,
          variant: 'outline',
          onClick: handlePrevious,
        }}
      />
    </div>
  );
}

export { Wizard };
