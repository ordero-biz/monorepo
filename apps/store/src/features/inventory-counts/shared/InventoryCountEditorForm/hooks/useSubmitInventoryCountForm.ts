'use client';

import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import { createCollectionBlurStore } from '@/lib/components/EditableCollection';
import type { UseSubmitInventoryCountFormArgs } from '../types';
import { isBlankInventoryCountEntry } from '../utils/entries';
import { mapInventoryCountFieldErrors } from '../utils/entryCollection';

export const useSubmitInventoryCountForm = ({
  defaultValues,
  successMessage,
  submitAction,
  onSaved,
}: UseSubmitInventoryCountFormArgs) => {
  const { add: addToast } = useToastManager();
  const [blurredFields] = useState(createCollectionBlurStore);
  const form = useForm({
    defaultValues,
    // Run all field validators even when change validation has already failed.
    canSubmitWhenInvalid: true,
    onSubmit: async ({ formApi, value }) => {
      const submittedEntryIds = value.inventoryCountEntries
        .filter((entry) => !isBlankInventoryCountEntry(entry))
        .map((entry) => entry.clientId);
      const result = await submitAction(value);

      if (!result.ok) {
        const { fieldErrors, formError } = result.error;

        formApi.setErrorMap({
          onSubmit: {
            fields: mapInventoryCountFieldErrors({
              fieldErrors,
              submittedEntryIds,
              currentEntries: formApi.state.values.inventoryCountEntries,
            }),
          },
        });

        if (formError) {
          addToast({ description: formError, type: 'error' });
        }

        return;
      }

      addToast({ description: successMessage, type: 'success' });

      await onSaved(result.data);
    },
  });

  const submit = async () => {
    if (form.state.isSubmitting) {
      return;
    }

    blurredFields.actions.recordSubmission(
      form.state.values.inventoryCountEntries
    );
    await form.handleSubmit();
  };

  return { form, submit, blurredFields };
};
