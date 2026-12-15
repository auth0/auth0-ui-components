/**
 * Guided setup card.
 * @module sso-guided-setup
 * @internal
 */

import { STRATEGY_DISPLAY_NAMES } from '@auth0/universal-components-core';
import { MessageSquareWarning, X } from 'lucide-react';
import * as React from 'react';

import { InstructionsPage } from '@/components/auth0/my-organization/shared/idp-management/sso-guided-setup/instructions-page';
import { SsoGuidedSetupCreateModal } from '@/components/auth0/my-organization/shared/idp-management/sso-guided-setup/sso-guided-setup-create-modal';
import { SsoStrategyIcon } from '@/components/auth0/my-organization/shared/idp-management/sso-provider-shared/sso-strategy-icon';
import { FormActions } from '@/components/auth0/shared/form-actions';
import { WizardStepper } from '@/components/auth0/shared/wizard-stepper';
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useGuidedSetupCreation } from '@/hooks/my-organization/idp-management/sso-guided-setup/use-guided-setup-creation';
import { useGuidedSetupPages } from '@/hooks/my-organization/idp-management/sso-guided-setup/use-guided-setup-pages';
import { useTranslator } from '@/hooks/shared/use-translator';
import { ATTRIBUTE_MAPPING_CONTENT_TYPE } from '@/lib/constants/my-organization/idp-management/idp-management-constants';
import { cn } from '@/lib/utils';
import { scrollToStart } from '@/lib/utils/shared/helper-utils';
import { useId } from '@/lib/utils/use-id-compat';
import type {
  InstructionSetup,
  SsoGuidedSetupProps,
} from '@/types/my-organization/idp-management/sso-guided-setup/sso-guided-setup-types';

/**
 * Guided setup for one strategy: a stepper of instruction pages and the current page's actions.
 * @param props - {@link SsoGuidedSetupProps}
 * @returns JSX element
 */
export function SsoGuidedSetup({
  strategy,
  kind = 'creation',
  connectionName,
  organizationDisplayName,
  provider = null,
  resolveSamlMetadata,
  configure,
  attributeMappings,
  attributeMappingsError,
  onRetryAttributeMappings,
  slots,
  entryContext,
  initialPageKey,
  renderers,
  enabled = true,
  hideLifecycleWarnings = false,
  autoFocus = false,
  isSubmitting = false,
  onBeforeCreate,
  onCreateProvider,
  onComplete,
  completeLabel,
  onCancel,
  onLeavePage,
  customMessages = {},
  className,
}: SsoGuidedSetupProps) {
  const { t } = useTranslator('idp_management.sso_guided_setup', customMessages);

  const { flow, isLoading, error, companyName, isDeprecated, showOutOfDate, dismissOutOfDate } =
    useGuidedSetupPages({
      kind,
      strategy,
      enabled,
      hideLifecycleWarnings,
      provider,
      attributeMappings,
      entryContext,
      initialPageKey,
    });
  const currentPage = flow.currentPage;
  const leavePage = React.useCallback(
    (navigate: () => void) => {
      if (currentPage) onLeavePage?.(currentPage);
      navigate();
    },
    [currentPage, onLeavePage],
  );
  const creation = useGuidedSetupCreation({
    flow,
    provider,
    leavePage,
    onBeforeCreate,
    onCreateProvider,
    onComplete,
    completeLabel,
  });
  const showCancel = Boolean(onCancel) && creation.primaryLabelKey === 'create_provisioning';
  const isBlockedByMappings =
    attributeMappingsError === 'unavailable' &&
    Boolean(
      currentPage?.contents.some((content) => content.type === ATTRIBUTE_MAPPING_CONTENT_TYPE),
    );
  const lifecycleOrganization = organizationDisplayName || t('company_fallback');
  const pageTitleId = useId();
  const pageTitleRef = React.useRef<HTMLHeadingElement>(null);
  const primaryButtonRef = React.useRef<HTMLButtonElement>(null);
  const shownPageKey = React.useRef(autoFocus ? undefined : currentPage?.key);

  React.useEffect(() => {
    const previousKey = shownPageKey.current;
    shownPageKey.current = currentPage?.key;
    if ((previousKey || autoFocus) && previousKey !== currentPage?.key) {
      const title = pageTitleRef.current;
      if (previousKey) scrollToStart(title);
      title?.scrollIntoView({ block: 'nearest' });
      title?.focus({ preventScroll: true });
    }
  }, [currentPage?.key]);

  const handleDismissOutOfDate = () => {
    dismissOutOfDate();
    pageTitleRef.current?.focus();
  };

  const setup = React.useMemo<InstructionSetup>(
    () => ({
      kind,
      strategy,
      connectionName,
      provider,
      resolveSamlMetadata,
      configure,
      attributeMappings,
      attributeMappingsError,
      onRetryAttributeMappings,
      slots,
      customMessages,
    }),
    [
      kind,
      strategy,
      connectionName,
      provider,
      resolveSamlMetadata,
      configure,
      attributeMappings,
      attributeMappingsError,
      onRetryAttributeMappings,
      slots,
      customMessages,
    ],
  );

  if (isLoading) {
    return (
      <Card className={className} data-slot="sso-guided-setup">
        <CardContent
          role="status"
          aria-live="polite"
          aria-label={t('loading')}
          className="flex items-center justify-center min-h-[200px]"
        >
          <Spinner />
        </CardContent>
      </Card>
    );
  }

  if (error || !currentPage) {
    let unavailableMessage = t('unavailable');
    if (error) unavailableMessage = t('load_error');
    else if (isDeprecated) {
      unavailableMessage = t('lifecycle.deprecated', {
        organizationDisplayName: lifecycleOrganization,
      });
    }

    return (
      <Card className={className} data-slot="sso-guided-setup">
        <CardContent>
          <p className="text-sm text-muted-foreground" role={error ? 'alert' : 'status'}>
            {unavailableMessage}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn('p-0', className)} data-slot="sso-guided-setup">
      <CardContent className="grid gap-8 p-6 md:grid-cols-[minmax(160px,220px)_1fr]">
        <nav aria-label={t('stepper_label')} className="space-y-4">
          <div className="flex items-center gap-2">
            <SsoStrategyIcon strategy={strategy} className="w-5 h-5 shrink-0 text-primary" />
            <span className="text-base font-medium">{STRATEGY_DISPLAY_NAMES[strategy]}</span>
          </div>
          <WizardStepper
            orientation="vertical"
            steps={flow.visiblePages.map((page) => ({ id: page.key, title: page.title }))}
            currentStep={flow.currentIndex}
            onStepClick={(index) => leavePage(() => flow.goToPage(index))}
          />
        </nav>

        <section className="min-w-0 space-y-6" aria-labelledby={pageTitleId}>
          {showOutOfDate && (
            <Alert
              variant="warning"
              role="status"
              className="pr-10"
              data-slot="sso-guided-setup-out-of-date"
            >
              <MessageSquareWarning aria-hidden="true" />
              <AlertDescription className="text-warning-foreground">
                {t('lifecycle.out_of_date', { organizationDisplayName: lifecycleOrganization })}
              </AlertDescription>
              <AlertAction>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  aria-label={t('lifecycle.dismiss')}
                  onClick={handleDismissOutOfDate}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </AlertAction>
            </Alert>
          )}

          <div className="space-y-2">
            <h3
              ref={pageTitleRef}
              id={pageTitleId}
              data-slot="sso-guided-setup-page-title"
              tabIndex={-1}
              className="scroll-mt-[var(--auth0-scroll-offset,0px)] text-lg font-medium text-foreground outline-none"
            >
              {currentPage.title}
            </h3>

            <InstructionsPage
              page={currentPage}
              setup={setup}
              renderers={renderers}
              className="[&>[data-slot=markdown]:first-child>p:first-child]:text-foreground [&>[data-slot=markdown]:first-child>p:first-child:not(:last-child)]:mb-6"
            />
          </div>

          {!isBlockedByMappings && (
            <FormActions
              align="right"
              isLoading={isSubmitting}
              showPrevious={showCancel}
              showUnsavedChanges={false}
              previousAction={{
                label: t('cancel'),
                variant: 'outline',
                disabled: isSubmitting,
                onClick: onCancel,
              }}
              nextButtonRef={primaryButtonRef}
              nextAction={{
                type: 'button',
                label: t(creation.primaryLabelKey),
                variant: 'primary',
                disabled: creation.isPrimaryDisabled,
                onClick: creation.handlePrimary,
              }}
            />
          )}
        </section>
      </CardContent>

      <SsoGuidedSetupCreateModal
        open={creation.isConfirmOpen}
        onOpenChange={creation.setConfirmOpen}
        onProceed={creation.handleProceed}
        isCreating={creation.isCreating || isSubmitting}
        companyName={companyName}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const primaryButton = primaryButtonRef.current;
          (primaryButton && !primaryButton.disabled ? primaryButton : pageTitleRef.current)?.focus({
            preventScroll: true,
          });
        }}
        customMessages={customMessages}
      />
    </Card>
  );
}
