'use client';

import type { ApiResult } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import { SUPPLY_STATUS } from '@/lib/domain/supplies/constants';
import type { SupplyDetails, SupplyStatus } from '@/lib/domain/supplies/types';
import type { SupplyFormValues, SupplySubmitIntent } from '../types';
import { isBlankSupplyEntry } from '../utils/entries';
import { createEntryBlurStore } from '../utils/entryBlur';
import { groupEntryErrors } from '../utils/entryCollection';
import { mapSupplyFieldErrors } from '../utils/mapSupplyFieldErrors';

type UseSubmitSupplyFormArgs = {
  defaultValues: SupplyFormValues;
  draftSuccessMessage: string;
  submitAction: (args: {
    value: SupplyFormValues;
    status: SupplyStatus;
  }) => Promise<ApiResult<SupplyDetails> | null>;
  onSaved: (supply: SupplyDetails) => Promise<void> | void;
};

const defaultSubmitMeta: { intent: SupplySubmitIntent } = { intent: 'draft' };

export const useSubmitSupplyForm = ({
  defaultValues,
  draftSuccessMessage,
  submitAction,
  onSaved,
}: UseSubmitSupplyFormArgs) => {
  const [blurredFields] = useState(createEntryBlurStore);
  const { add: addToast } = useToastManager();
  const [pendingIntent, setPendingIntent] = useState<SupplySubmitIntent | null>(
    null
  );
  const form = useForm({
    defaultValues,
    // Run all field validators even when change validation has already failed.
    canSubmitWhenInvalid: true,
    onSubmitMeta: defaultSubmitMeta,
    onSubmit: async ({ formApi, value, meta }) => {
      if (
        meta.intent === 'finalize' &&
        value.supplyEntries.every(isBlankSupplyEntry)
      ) {
        addToast({
          description: 'Add at least one product before finalizing.',
          type: 'error',
        });
        return;
      }

      const status =
        meta.intent === 'finalize'
          ? SUPPLY_STATUS.COMPLETED
          : SUPPLY_STATUS.DRAFT;
      const submittedEntryIds = value.supplyEntries
        .filter((entry) => !isBlankSupplyEntry(entry))
        .map((entry) => entry.clientId);
      const result = await submitAction({ value, status });

      if (!result) {
        addToast({ description: 'No changes to save.', type: 'info' });
        return;
      }

      if (!result.ok) {
        const currentEntries = formApi.state.values.supplyEntries;
        const fields = mapSupplyFieldErrors({
          fieldErrors: result.error.fieldErrors,
          submittedEntryIds,
          currentEntries,
        });
        formApi.setErrorMap({
          onSubmit: {
            fields: groupEntryErrors(fields, currentEntries),
          },
        });
        addToast({
          description: result.error.message || 'Could not save the supply.',
          type: 'error',
        });
        return;
      }

      addToast({
        description:
          status === SUPPLY_STATUS.COMPLETED
            ? 'Supply finalized. It can no longer be edited.'
            : draftSuccessMessage,
        type: 'success',
      });

      await onSaved(result.data);
    },
  });

  const submit = async (intent: SupplySubmitIntent) => {
    if (form.state.isSubmitting) {
      return;
    }

    setPendingIntent(intent);
    try {
      await form.handleSubmit({ intent });
    } finally {
      setPendingIntent(null);
    }
  };

  // A saved revision can reuse the same row IDs. Reset cell interaction
  // history before the resolver replays any unsaved changes.
  const reset = (defaults: SupplyFormValues) => {
    blurredFields.actions.reset();
    form.reset(defaults);
  };

  return { form, submit, pendingIntent, blurredFields, reset };
};
