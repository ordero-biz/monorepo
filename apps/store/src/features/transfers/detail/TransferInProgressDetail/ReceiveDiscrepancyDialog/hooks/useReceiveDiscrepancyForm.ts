'use client';

import { useForm } from '@tanstack/react-form';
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
        // Submit validation guarantees a unit cost for every surplus.
        value.surpluses.flatMap(({ entryId, surplusUnitCost }) =>
          surplusUnitCost === undefined ? [] : [{ entryId, surplusUnitCost }]
        )
      );
    },
  });

  return { form };
};
