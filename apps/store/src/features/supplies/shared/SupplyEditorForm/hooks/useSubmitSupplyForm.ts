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
import { SUPPLY_STATUS } from '@/lib/domain/supplies/constants';
import type { SupplyDetails, SupplyStatus } from '@/lib/domain/supplies/types';
import type { SupplyFormValues, SupplySubmitIntent } from '../types';
import { isBlankSupplyEntry } from '../utils/entries';
import {
  getSupplyEntryVariantId,
  mapSupplyFieldErrors,
} from '../utils/entryCollection';

const SUPPLY_CODE_MAP = {
  [API_ERROR_CODES.SUPPLY_NUMBER_ALREADY_EXISTS]: 'supplyNumber',
} as const;

const SUPPLY_DUPLICATE_ENTRY_ERROR = {
  code: API_ERROR_CODES.SUPPLY_ENTRY_DUPLICATED_IN_REQUEST,
  field: 'productVariant',
  getKey: getSupplyEntryVariantId,
  message: API_ERROR_MESSAGES.SUPPLY_ENTRY_DUPLICATED_IN_REQUEST,
} as const;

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
  const [blurredFields] = useState(createCollectionBlurStore);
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
        const { fields, formError } = mapCollectionApiError({
          error: result.error,
          formApi,
          collectionName: 'supplyEntries',
          mapFieldErrors: mapSupplyFieldErrors,
          submittedEntryIds,
          currentEntries: formApi.state.values.supplyEntries,
          codeMap: SUPPLY_CODE_MAP,
          duplicateEntry: SUPPLY_DUPLICATE_ENTRY_ERROR,
          fallbackMessage: 'Could not save the supply.',
        });
        formApi.setErrorMap({ onSubmit: { fields } });
        if (formError) {
          addToast({ description: formError, type: 'error' });
        }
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
