'use client';

import { useForm } from '@tanstack/react-form';
import { useMemo } from 'react';
import type {
  ReceiveDiscrepancyFormValues,
  UseReceiveDiscrepancyFormArgs,
} from '../types';
import { indexPreviews } from '../utils/indexPreviews';

export const useReceiveDiscrepancyForm = ({
  discrepancies,
  surplusPreviews,
  onConfirm,
}: UseReceiveDiscrepancyFormArgs) => {
  const surplusRows = useMemo(
    () =>
      discrepancies.surpluses.map((row) => ({
        ...row,
        clientId: String(row.entry.id),
      })),
    [discrepancies.surpluses]
  );

  // TanStack applies new defaults when suggestions arrive only while untouched.
  const defaultValues = useMemo<ReceiveDiscrepancyFormValues>(() => {
    const previews = indexPreviews(surplusPreviews);
    return {
      surpluses: surplusRows.map(({ clientId, entry }) => ({
        clientId,
        surplusUnitCost: previews.get(entry.id)?.suggestedUnitCost ?? undefined,
      })),
    };
  }, [surplusRows, surplusPreviews]);

  const form = useForm({
    defaultValues,
    canSubmitWhenInvalid: true,
    onSubmit: ({ value }) => {
      const prices = new Map(
        value.surpluses.map((row) => [row.clientId, row.surplusUnitCost])
      );
      onConfirm(
        surplusRows.flatMap(({ clientId, entry }) => {
          const surplusUnitCost = prices.get(clientId);
          return surplusUnitCost === undefined
            ? []
            : [{ entryId: entry.id, surplusUnitCost }];
        })
      );
    },
  });

  return { form, surplusRows };
};
