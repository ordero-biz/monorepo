'use client';

import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import {
  createCollectionBlurStore,
  mapCollectionApiError,
} from '@/lib/components/EditableCollection';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferSubmitIntent, UseSubmitTransferFormArgs } from '../types';
import { isBlankTransferEntry } from '../utils/entries';
import { mapTransferFieldErrors } from '../utils/entryCollection';

const TRANSFER_CODE_MAP = {
  [API_ERROR_CODES.WAREHOUSE_TRANSFER_NUMBER_ALREADY_EXISTS]: 'transferNumber',
  [API_ERROR_CODES.WAREHOUSE_TRANSFER_WAREHOUSES_MUST_DIFFER]:
    'destinationWarehouse',
} as const;

type TransferSubmitMeta = { intent: TransferSubmitIntent };

const defaultSubmitMeta: TransferSubmitMeta = { intent: 'draft' };

export const useSubmitTransferForm = ({
  defaultValues,
  draftSuccessMessage,
  submitAction,
  onSaved,
}: UseSubmitTransferFormArgs) => {
  const { add: addToast } = useToastManager();
  const [pendingIntent, setPendingIntent] =
    useState<TransferSubmitIntent | null>(null);
  const [blurredFields] = useState(createCollectionBlurStore);
  const form = useForm({
    canSubmitWhenInvalid: true,
    defaultValues,
    onSubmitMeta: defaultSubmitMeta,
    onSubmit: async ({ formApi, value, meta }) => {
      if (
        meta.intent !== 'draft' &&
        value.transferEntries.every(isBlankTransferEntry)
      ) {
        addToast({
          description: 'Add at least one product before transferring.',
          type: 'error',
        });
        return;
      }

      const status =
        meta.intent === 'transfer'
          ? TRANSFER_STATUS.IN_TRANSIT
          : TRANSFER_STATUS.DRAFT;
      const submittedEntryIds = value.transferEntries
        .filter((entry) => !isBlankTransferEntry(entry))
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
          collectionName: 'transferEntries',
          mapFieldErrors: mapTransferFieldErrors,
          submittedEntryIds,
          currentEntries: formApi.state.values.transferEntries,
          codeMap: TRANSFER_CODE_MAP,
          fallbackMessage: 'Could not save the transfer.',
        });
        formApi.setErrorMap({ onSubmit: { fields } });
        if (formError) {
          addToast({ description: formError, type: 'error' });
        }
        return;
      }

      addToast({
        description:
          status === TRANSFER_STATUS.IN_TRANSIT
            ? 'Transfer started. Products are in transit.'
            : draftSuccessMessage,
        type: 'success',
      });

      await onSaved(result.data);
    },
  });

  const submit = async (intent: TransferSubmitIntent) => {
    if (form.state.isSubmitting) {
      return;
    }

    blurredFields.actions.recordSubmission(form.state.values.transferEntries);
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
