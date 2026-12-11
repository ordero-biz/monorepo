'use client';

import { useForm } from '@tanstack/react-form';
import { useEffect } from 'react';
import type { ReceiveDiscrepancies } from '../../types';
import type {
  ReceiveDiscrepancyFormValues,
  UseReceiveDiscrepancyFormArgs,
} from '../types';

export const getReceiveDiscrepancyFormDefaults = ({
  surpluses,
}: ReceiveDiscrepancies): ReceiveDiscrepancyFormValues => ({
  surpluses: surpluses.map(({ entry }) => ({
    entryId: entry.id,
    surplusUnitCost: undefined,
  })),
});

export const useReceiveDiscrepancyForm = ({
  discrepancies,
  onConfirm,
}: UseReceiveDiscrepancyFormArgs) => {
  const form = useForm({
    defaultValues: getReceiveDiscrepancyFormDefaults(discrepancies),
    onSubmit: ({ value }) => {
      onConfirm(
        // Derive entryId from current discrepancies so re-opening after edits never sends stale ids.
        discrepancies.surpluses.flatMap(({ entry }, index) => {
          const surplusUnitCost = value.surpluses[index]?.surplusUnitCost;
          return surplusUnitCost === undefined
            ? []
            : [{ entryId: entry.id, surplusUnitCost }];
        })
      );
    },
  });

  useEffect(() => {
    form.reset(getReceiveDiscrepancyFormDefaults(discrepancies));
  }, [discrepancies, form]);

  return { form };
};
