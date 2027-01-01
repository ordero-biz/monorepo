'use client';

import type { ApiResult } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import {
  createCollectionBlurStore,
  mapCollectionApiError,
} from '@/lib/components/EditableCollection';
import {
  API_ERROR_CODES,
  API_ERROR_MESSAGES,
} from '@/lib/constants/apiErrorCodes';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type {
  SurplusDetails,
  SurplusStatus,
} from '@/lib/domain/surpluses/types';
import type { SurplusFormValues, SurplusSubmitIntent } from '../types';
import { isBlankSurplusEntry } from '../utils/entries';
import {
  getSurplusEntryVariantId,
  mapSurplusFieldErrors,
} from '../utils/entryCollection';

const SURPLUS_CODE_MAP = {
  [API_ERROR_CODES.INVENTORY_SURPLUS_NUMBER_ALREADY_EXISTS]: 'surplusNumber',
} as const;

const SURPLUS_DUPLICATE_ENTRY_ERROR = {
  code: API_ERROR_CODES.INVENTORY_SURPLUS_ENTRY_DUPLICATED_IN_REQUEST,
  field: 'productVariant',
  getKey: getSurplusEntryVariantId,
  message: API_ERROR_MESSAGES.INVENTORY_SURPLUS_ENTRY_DUPLICATED_IN_REQUEST,
} as const;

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
          description: 'Add at least one product before finalizing.',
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
        const { fields, formError } = mapCollectionApiError({
          error: result.error,
          formApi,
          collectionName: 'surplusEntries',
          mapFieldErrors: mapSurplusFieldErrors,
          submittedEntryIds,
          currentEntries: formApi.state.values.surplusEntries,
          codeMap: SURPLUS_CODE_MAP,
          duplicateEntry: SURPLUS_DUPLICATE_ENTRY_ERROR,
          fallbackMessage: 'Could not save the surplus.',
        });
        formApi.setErrorMap({ onSubmit: { fields } });
        if (formError) {
          addToast({ description: formError, type: 'error' });
        }
        return;
      }

      addToast({
        description:
          status === SURPLUS_STATUS.COMPLETED
            ? 'Surplus finalized. It can no longer be edited.'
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
