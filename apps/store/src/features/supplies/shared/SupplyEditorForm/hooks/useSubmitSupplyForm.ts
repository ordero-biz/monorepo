'use client';

import type { ApiError, ApiResult } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import {
  createCollectionBlurStore,
  createEntryErrors,
} from '@/lib/components/EditableCollection';
import {
  API_ERROR_CODES,
  API_ERROR_MESSAGES,
} from '@/lib/constants/apiErrorCodes';
import { SUPPLY_STATUS } from '@/lib/domain/supplies/constants';
import type { SupplyDetails, SupplyStatus } from '@/lib/domain/supplies/types';
import {
  mapApiFormError,
  splitMountedFormErrors,
} from '@/lib/utils/form/error/mapApiFormError';
import type {
  SupplyEntryFormValues,
  SupplyFormValues,
  SupplySubmitIntent,
} from '../types';
import { isBlankSupplyEntry } from '../utils/entries';
import { mapSupplyFieldErrors } from '../utils/entryCollection';

const SUPPLY_CODE_MAP = {
  [API_ERROR_CODES.SUPPLY_NUMBER_ALREADY_EXISTS]: 'supplyNumber',
} as const;

const mapDuplicateSupplyEntryErrors = (
  currentEntries: readonly SupplyEntryFormValues[]
) => {
  const counts = new Map<number, number>();
  for (const entry of currentEntries) {
    const variantId = entry.productVariant?.id;
    if (variantId !== undefined) {
      counts.set(variantId, (counts.get(variantId) ?? 0) + 1);
    }
  }

  const errors = createEntryErrors();
  const message = API_ERROR_MESSAGES.SUPPLY_ENTRY_DUPLICATED_IN_REQUEST;
  for (const entry of currentEntries) {
    const variantId = entry.productVariant?.id;
    if (variantId !== undefined && (counts.get(variantId) ?? 0) > 1) {
      errors.cells.set(`${entry.clientId}.productVariant`, message);
    }
  }

  return errors.cells.size > 0 ? errors : null;
};

const resolveSupplySubmitError = ({
  error,
  submittedEntryIds,
  currentEntries,
}: {
  error: ApiError;
  submittedEntryIds: readonly string[];
  currentEntries: readonly SupplyEntryFormValues[];
}) => {
  if (error.code === API_ERROR_CODES.SUPPLY_ENTRY_DUPLICATED_IN_REQUEST) {
    const duplicateEntryErrors = mapDuplicateSupplyEntryErrors(currentEntries);
    if (duplicateEntryErrors) {
      return {
        headerErrors: {} as Record<string, string>,
        supplyEntriesErrors: duplicateEntryErrors,
        formError: undefined,
      };
    }

    return {
      headerErrors: {} as Record<string, string>,
      supplyEntriesErrors: undefined,
      formError: API_ERROR_MESSAGES.SUPPLY_ENTRY_DUPLICATED_IN_REQUEST,
    };
  }

  const mapped = mapApiFormError(error, { codeMap: SUPPLY_CODE_MAP });
  const { supplyEntries: supplyEntriesErrors, ...headerErrors } =
    mapSupplyFieldErrors({
      fieldErrors: mapped.fieldErrors as Record<string, string> | undefined,
      submittedEntryIds,
      currentEntries,
    });

  const hasRawFieldErrors = Boolean(
    mapped.fieldErrors && Object.keys(mapped.fieldErrors).length > 0
  );
  const hasMappedErrors =
    Object.keys(headerErrors).length > 0 || Boolean(supplyEntriesErrors);

  return {
    headerErrors: headerErrors as Record<string, string>,
    supplyEntriesErrors,
    formError:
      mapped.formError ??
      (hasRawFieldErrors && !hasMappedErrors
        ? API_ERROR_MESSAGES.VALIDATION_ERROR
        : undefined),
  };
};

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
        const { headerErrors, supplyEntriesErrors, formError } =
          resolveSupplySubmitError({
            error: result.error,
            submittedEntryIds,
            currentEntries: formApi.state.values.supplyEntries,
          });
        const mountedHeaders = splitMountedFormErrors(formApi, {
          ...(Object.keys(headerErrors).length > 0
            ? { fieldErrors: headerErrors }
            : {}),
          formError,
        });
        const fields = {
          ...(mountedHeaders.fieldErrors ?? {}),
          ...(supplyEntriesErrors
            ? { supplyEntries: supplyEntriesErrors }
            : {}),
        };
        formApi.setErrorMap({
          onSubmit: { fields },
        });

        const resolvedFormError =
          mountedHeaders.formError ??
          (Object.keys(fields).length === 0
            ? result.error.message || 'Could not save the supply.'
            : undefined);

        if (resolvedFormError) {
          addToast({
            description: resolvedFormError,
            type: 'error',
          });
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
