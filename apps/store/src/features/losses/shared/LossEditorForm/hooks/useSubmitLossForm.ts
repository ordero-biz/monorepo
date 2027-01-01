'use client';

import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import {
  createCollectionBlurStore,
  mapCollectionApiError,
} from '@/lib/components/EditableCollection';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossSubmitIntent, UseSubmitLossFormArgs } from '../types';
import { isBlankLossEntry } from '../utils/entries';
import { mapLossFieldErrors } from '../utils/entryCollection';

const LOSS_CODE_MAP = {
  [API_ERROR_CODES.INVENTORY_LOSS_NUMBER_ALREADY_EXISTS]: 'lossNumber',
} as const;

const defaultSubmitMeta: { intent: LossSubmitIntent } = { intent: 'draft' };

export const useSubmitLossForm = ({
  defaultValues,
  draftSuccessMessage,
  submitAction,
  onSaved,
}: UseSubmitLossFormArgs) => {
  const { add: addToast } = useToastManager();
  const [pendingIntent, setPendingIntent] = useState<LossSubmitIntent | null>(
    null
  );
  const [blurredFields] = useState(createCollectionBlurStore);
  const form = useForm({
    defaultValues,
    // Run all field validators even when change validation has already failed.
    canSubmitWhenInvalid: true,
    onSubmitMeta: defaultSubmitMeta,
    onSubmit: async ({ formApi, value, meta }) => {
      if (
        meta.intent === 'complete' &&
        value.lossEntries.every(isBlankLossEntry)
      ) {
        addToast({
          description: 'Add at least one product before finalizing.',
          type: 'error',
        });
        return;
      }

      const status =
        meta.intent === 'complete' ? LOSS_STATUS.COMPLETED : LOSS_STATUS.DRAFT;
      const submittedEntryIds = value.lossEntries
        .filter((entry) => !isBlankLossEntry(entry))
        .map((entry) => entry.clientId);
      const result = await submitAction({ value, status });

      if (!result) {
        addToast({ description: 'No changes to save.', type: 'info' });
        return;
      }

      if (!result.ok) {
        const { fields, formError } = mapCollectionApiError({
          error: result.error,
          formApi,
          collectionName: 'lossEntries',
          mapFieldErrors: mapLossFieldErrors,
          submittedEntryIds,
          currentEntries: formApi.state.values.lossEntries,
          codeMap: LOSS_CODE_MAP,
          fallbackMessage: 'Could not save the loss.',
        });
        formApi.setErrorMap({ onSubmit: { fields } });
        if (formError) {
          addToast({ description: formError, type: 'error' });
        }
        return;
      }

      addToast({
        description:
          status === LOSS_STATUS.COMPLETED
            ? 'Loss finalized. It can no longer be edited.'
            : draftSuccessMessage,
        type: 'success',
      });

      await onSaved(result.data);
    },
  });

  const submit = async (intent: LossSubmitIntent) => {
    if (form.state.isSubmitting) {
      return;
    }

    blurredFields.actions.recordSubmission(form.state.values.lossEntries);
    setPendingIntent(intent);
    try {
      await form.handleSubmit({ intent });
    } finally {
      setPendingIntent(null);
    }
  };

  const reset = (defaults: typeof defaultValues) => {
    blurredFields.actions.reset();
    form.reset(defaults);
  };
  return { form, submit, pendingIntent, blurredFields, reset };
};
