/**
 * Domain verification modal.
 * @module domain-verify-modal
 * @internal
 */

import { MessageSquare } from 'lucide-react';
import React from 'react';

import { CopyableTextField } from '@/components/auth0/shared/copyable-text-field';
import { PermissionDeniedTooltip } from '@/components/auth0/shared/permission-denied-tooltip';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { useTranslator } from '@/hooks/shared/use-translator';
import { cn } from '@/lib/utils';
import type { DomainVerifyModalProps } from '@/types/my-organization/domain-management/domain-verify-types';

/**
 *
 * @param props - Component props.
 * @param props.translatorKey - Translation namespace key
 * @param props.className - Optional CSS class name for styling
 * @param props.customMessages - Custom translation messages to override defaults
 * @param props.isOpen - Whether the modal/dialog is open
 * @param props.isLoading - Whether the component is in a loading state
 * @param props.permissions - What the current user is allowed to do
 * @param props.domain - Domain object or domain name
 * @param props.error - Error message or error object to display
 * @param props.onClose - Callback fired when the component should close
 * @param props.onVerify - Callback fired when verify action is triggered
 * @param props.onDelete - Callback fired when delete action is triggered
 * @returns JSX element
 */
export function DomainVerifyModal({
  translatorKey = 'domain_management.domain_verify.modal',
  className,
  customMessages,
  isOpen,
  isLoading,
  permissions,
  domain,
  error,
  classes,
  onClose,
  onVerify,
  onDelete,
}: DomainVerifyModalProps) {
  const { t } = useTranslator(translatorKey, customMessages);

  const handleVerify = React.useCallback(() => {
    if (domain) {
      onVerify(domain);
    }
  }, [onVerify, domain]);

  const handleDelete = React.useCallback(() => {
    if (domain) {
      onDelete(domain);
    }
  }, [onDelete, domain]);

  return (
    <Modal
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      className={cn('p-10 break-all', classes?.['DomainTableVerifyModal-dialogContent'])}
      title={t('title', { domainName: domain?.domain })}
      content={
        <div className={cn('space-y-4', className)}>
          {error && (
            <Alert variant="destructive">
              <MessageSquare className="h-4 w-4" />
              <AlertDescription className="text-destructive-foreground">{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="txt-record-name" className="text-sm font-medium text-foreground">
              {t('txt_record_name.label')}
            </Label>
            <CopyableTextField
              id="txt-record-name"
              value={domain?.verification_host || ''}
              readOnly
              className="text-sm"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="txt-record-content" className="text-sm font-medium text-foreground">
              {t('txt_record_content.label')}
            </Label>
            <CopyableTextField
              id="txt-record-content"
              value={domain?.verification_txt || ''}
              readOnly
              className="text-sm"
            />
          </div>

          <div className="space-y-2 pt-4 border-t border-gray-200">
            <div className="flex items-center gap-2">
              <span className="text-sm text-foreground font-medium">
                {t('verification_status.label')}
              </span>
              <Badge variant="warning">{t('verification_status.pending')}</Badge>
            </div>
            <p className={'text-muted-foreground text-paragraph'}>
              {t('verification_status.description')}
            </p>
          </div>

          <div className="flex gap-2 pt-2 -mb-4">
            <PermissionDeniedTooltip
              customMessages={customMessages}
              enabled={!permissions.canVerifyDomain}
            >
              <Button
                variant="outline"
                onClick={handleVerify}
                disabled={isLoading || !permissions.canVerifyDomain}
              >
                {isLoading ? <Spinner size="sm" /> : t('actions.verify_button_text')}
              </Button>
            </PermissionDeniedTooltip>
            <PermissionDeniedTooltip
              customMessages={customMessages}
              enabled={!permissions.canDeleteDomain}
            >
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={isLoading || !permissions.canDeleteDomain}
              >
                {t('actions.delete_button_text')}
              </Button>
            </PermissionDeniedTooltip>
          </div>
        </div>
      }
      modalActions={{
        showNext: false,
        previousAction: {
          label: t('actions.done_button_text'),
          onClick: onClose,
          variant: 'primary',
        },
      }}
    />
  );
}
