'use client';

import { useForm } from '@tanstack/react-form';
import type {
  ReceiveDiscrepancyFormValues,
  UseReceiveDiscrepancyFormArgs,
} from '../types';

const getReceiveDiscrepancyFormDefaults = ({
  discrepancies,
  surplusPreviews,
}: Pick<
  UseReceiveDiscrepancyFormArgs,
  'discrepancies' | 'surplusPreviews'
>): ReceiveDiscrepancyFormValues => ({
  surpluses: discrepancies.surpluses.map(({ entry }) => ({
    entryId: entry.id,
    surplusUnitCost:
      surplusPreviews?.find(
        ({ transferEntryId }) => transferEntryId === entry.id
      )?.suggestedUnitCost ?? undefined,
  })),
});

export const useReceiveDiscrepancyForm = ({
  discrepancies,
  surplusPreviews,
  onConfirm,
}: UseReceiveDiscrepancyFormArgs) => {
  const form = useForm({
    // Suggested prices arrive after mount and fill the form while it is untouched.
    defaultValues: getReceiveDiscrepancyFormDefaults({
      discrepancies,
      surplusPreviews,
    }),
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

  return { form };
};
