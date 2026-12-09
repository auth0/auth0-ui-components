/**
 * SSO provider attribute mappings display.
 * @module sso-provider-attribute-mappings
 * @internal
 */

import {
  STRATEGY_DISPLAY_NAMES,
  type BaseUserAttributeMapItem,
} from '@auth0/universal-components-core';
import { Info } from 'lucide-react';
import * as React from 'react';

import { CopyableTextField } from '@/components/auth0/shared/copyable-text-field';
import type { Column } from '@/components/auth0/shared/data-table';
import { Mapping } from '@/components/auth0/shared/mapping';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useTranslator } from '@/hooks/shared/use-translator';
import { SCIM_NAMESPACE } from '@/lib/constants/my-organization/idp-management/idp-management-constants';
import { cn } from '@/lib/utils';
import type { SsoProviderAttributeMappingsProps } from '@/types/my-organization/idp-management/sso-provider/sso-provider-edit-types';

type AttributeItem = BaseUserAttributeMapItem & {
  provisioning_field?: string;
  sso_field?: string[];
};

const CHANGE_STATUS = {
  UPDATED: 'updated',
  REMOVED: 'removed',
  NEW: 'new',
} as const;

type ChangeStatus = (typeof CHANGE_STATUS)[keyof typeof CHANGE_STATUS];

const STATUS_VARIANTS: Record<ChangeStatus, 'info' | 'warning' | 'default'> = {
  [CHANGE_STATUS.UPDATED]: 'info',
  [CHANGE_STATUS.REMOVED]: 'warning',
  [CHANGE_STATUS.NEW]: 'default',
};

const getChangeStatus = (item: BaseUserAttributeMapItem): ChangeStatus | null => {
  const { is_extra: isRemoved, is_missing: isNew } = item;

  if (isRemoved && isNew) return CHANGE_STATUS.UPDATED;
  if (isRemoved) return CHANGE_STATUS.REMOVED;
  if (isNew) return CHANGE_STATUS.NEW;

  return null;
};

const AttributeNameCell = ({
  item,
  section,
  t,
}: {
  item: BaseUserAttributeMapItem;
  section: 'required' | 'optional';
  t: (key: string) => string;
}) => {
  const status = getChangeStatus(item);

  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className="truncate text-sm font-medium">{item.label}</span>

      {item.description && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Info
              className="h-4 w-4 text-muted-foreground shrink-0 cursor-help"
              aria-hidden="true"
            />
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            {item.description}
          </TooltipContent>
        </Tooltip>
      )}

      {status && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge
              variant={STATUS_VARIANTS[status]}
              size="sm"
              className="shrink-0 uppercase tracking-tight cursor-help"
            >
              {t(`mappings.${section}.table.tags.${status}.label`)}
            </Badge>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            {t(`mappings.${section}.table.tags.${status}.tooltip`)}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
};

/**
 * Displays SSO provider attribute mappings configuration.
 *
 * @param props - Component props.
 * @param props.userAttributeMap - User attribute mapping configuration.
 * @param props.strategy - SSO strategy type.
 * @param props.isProvisioning - Whether provisioning is enabled.
 * @param props.hideExternalNamespace - Leave out the External Namespace field.
 * @param props.customMessages - Custom i18n message overrides.
 * @param props.hideHeader - Hides the section title and description.
 * @param props.showEmptyOptional - Shows the Optional Attributes section with a notice when it's empty.
 * @param props.className - Additional CSS class names.
 * @returns Attribute mappings component.
 * @internal
 */
export function SsoProviderAttributeMappings({
  userAttributeMap = [],
  strategy,
  isProvisioning = false,
  hideExternalNamespace = false,
  hideHeader = false,
  showEmptyOptional = false,
  customMessages,
  className,
}: SsoProviderAttributeMappingsProps) {
  const { t } = useTranslator('idp_management.edit_sso_provider', customMessages);

  const strategyLabel = React.useMemo(() => {
    if (!strategy) return '';
    const knownStrategy = (STRATEGY_DISPLAY_NAMES as Record<string, string>)[strategy];
    return knownStrategy || strategy;
  }, [strategy]);

  const { requiredItems, optionalItems } = React.useMemo(() => {
    const required: AttributeItem[] = [];
    const optional: AttributeItem[] = [];

    userAttributeMap?.forEach((item) => {
      if (item.is_required) required.push(item);
      else optional.push(item);
    });

    return { requiredItems: required, optionalItems: optional };
  }, [userAttributeMap]);

  const getColumns = React.useCallback(
    (section: 'required' | 'optional'): Column<AttributeItem>[] => [
      {
        accessorKey: 'label',
        type: 'text',
        width: '30%',
        title: t(`mappings.${section}.table.columns.attribute_name_label`),
        render: (item) => <AttributeNameCell item={item} section={section} t={t} />,
      },
      {
        accessorKey: isProvisioning ? 'provisioning_field' : 'sso_field',
        type: 'custom',
        width: '70%',
        title: t(`mappings.${section}.table.columns.external_field_label`),
        render: (item: AttributeItem) => {
          const value = isProvisioning ? item.provisioning_field : item.sso_field?.join(', ');
          return <CopyableTextField value={value ?? ''} />;
        },
      },
    ],
    [t, isProvisioning],
  );

  return (
    <div className={cn('space-y-6', className)}>
      <Mapping
        title={hideHeader ? undefined : t('mappings.title')}
        description={
          hideHeader
            ? undefined
            : t(isProvisioning ? 'mappings.description' : 'mappings.description_provider_tab')
        }
        expanded
        card={{
          title: t('mappings.required.title'),
          description: t('mappings.required.description', { strategy: strategyLabel }),
          table: {
            items: requiredItems,
            columns: getColumns('required'),
          },
        }}
        content={
          isProvisioning && !hideExternalNamespace ? (
            <div className="space-y-1.5 pt-2">
              <Label className="text-sm font-medium">
                {t('mappings.external_namespace.label')}
              </Label>
              <CopyableTextField value={SCIM_NAMESPACE} readOnly />
            </div>
          ) : null
        }
      />

      {(optionalItems.length > 0 || showEmptyOptional) && (
        <Mapping
          expanded
          card={{
            title: t('mappings.optional.title'),
            description: t('mappings.optional.description'),
            table: {
              items: optionalItems,
              columns: getColumns('optional'),
            },
            emptyMessage: t('mappings.optional.empty'),
          }}
          content={null}
        />
      )}
    </div>
  );
}
