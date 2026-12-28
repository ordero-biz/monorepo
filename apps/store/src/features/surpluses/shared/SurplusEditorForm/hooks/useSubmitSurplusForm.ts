'use client';

import type { ApiResult } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import { createCollectionBlurStore } from '@/lib/components/EditableCollection';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type {
  SurplusDetails,
  SurplusStatus,
} from '@/lib/domain/surpluses/types';
import type { SurplusFormValues, SurplusSubmitIntent } from '../types';
import { isBlankSurplusEntry } from '../utils/entries';
import { mapSurplusFieldErrors } from '../utils/entryCollection';

type UseSubmitSurplusFormArgs = {
  defaultValues: SurplusFormValues;
  draftSuccessMessage: string;
  submitAction: (args: {
    value: SurplusFormValues;
    status: SurplusStatus;
  }) => Promise<ApiResult<SurplusDetails> | null>;
  onSaved: (surplus: SurplusDetails) => Promise<void> | void;
};

const defaultSubmitMeta: { intent: SurplusSubmitIntent } = { intent: 'draft' };

export const useSubmitSurplusForm = ({
  defaultValues,
  draftSuccessMessage,
  submitAction,
  onSaved,
}: UseSubmitSurplusFormArgs) => {
  const [blurredFields] = useState(createCollectionBlurStore);
  const { add: addToast } = useToastManager();
  const [pendingIntent, setPendingIntent] =
    useState<SurplusSubmitIntent | null>(null);
  const form = useForm({
    defaultValues,
    // Run all field validators even when change validation has already failed.
    canSubmitWhenInvalid: true,
    onSubmitMeta: defaultSubmitMeta,
    onSubmit: async ({ formApi, value, meta }) => {
      if (
        meta.intent === 'complete' &&
        value.surplusEntries.every(isBlankSurplusEntry)
      ) {
        addToast({
          description: 'Add at least one product before completing.',
          type: 'error',
        });
        return;
      }

      const status =
        meta.intent === 'complete'
          ? SURPLUS_STATUS.COMPLETED
          : SURPLUS_STATUS.DRAFT;
      const submittedEntryIds = value.surplusEntries
        .filter((entry) => !isBlankSurplusEntry(entry))
        .map((entry) => entry.clientId);
      const result = await submitAction({ value, status });

      if (!result) {
        addToast({ description: 'No changes to save.', type: 'info' });
        return;
      }

      if (!result.ok) {
        formApi.setErrorMap({
          onSubmit: {
            fields: mapSurplusFieldErrors({
              fieldErrors: result.error.fieldErrors,
              submittedEntryIds,
              currentEntries: formApi.state.values.surplusEntries,
            }),
          },
        });
        addToast({
          description: result.error.message || 'Could not save the surplus.',
          type: 'error',
        });
        return;
      }

      addToast({
        description:
          status === SURPLUS_STATUS.COMPLETED
            ? 'Surplus completed. It can no longer be edited.'
            : draftSuccessMessage,
        type: 'success',
      });

      await onSaved(result.data);
    },
  });

  const submit = async (intent: SurplusSubmitIntent) => {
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

  const reset = (defaults: SurplusFormValues) => {
    blurredFields.actions.reset();
    form.reset(defaults);
  };
  return { form, submit, pendingIntent, blurredFields, reset };
};
