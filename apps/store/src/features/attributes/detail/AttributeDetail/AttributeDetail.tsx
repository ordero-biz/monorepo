'use client';

import { Alert } from '@ordero/ui';
import { ATTRIBUTE_STATUS } from '@/lib/domain/attributes/constants';
import { useAttributeQuery } from '@/lib/hooks/attributes/useAttributeQuery';
import { AttributeDetailHeader } from './AttributeDetailHeader';
import { AttributeDetailValues } from './AttributeDetailValues';
import type { AttributeDetailProps } from './types';

export const AttributeDetail = ({ attributeId }: AttributeDetailProps) => {
  const attributeQuery = useAttributeQuery(attributeId);

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <AttributeDetailHeader attributeId={attributeId} />
      {!attributeQuery.isError &&
        attributeQuery.data?.status === ATTRIBUTE_STATUS.DRAFT && (
          <Alert severity="neutral">
            <strong>Draft.</strong> This attribute cannot be assigned to
            products, and its values cannot be activated until you activate the
            attribute.
          </Alert>
        )}
      <AttributeDetailValues attributeId={attributeId} />
    </div>
  );
};
