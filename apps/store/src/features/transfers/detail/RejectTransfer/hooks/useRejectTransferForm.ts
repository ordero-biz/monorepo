'use client';

import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import type {
  RejectTransferFormValues,
  UseRejectTransferFormArgs,
} from '../types';
import { getRejectData } from '../utils/getRejectData';
import { submitRejectTransfer } from '../utils/submitAction';

const defaultValues: RejectTransferFormValues = {
  rejectionReason: null,
  rejectionComment: '',
};

export const useRejectTransferForm = ({
  transferId,
  onRejected,
  onConflict,
}: UseRejectTransferFormArgs) => {
  const { add: addToast } = useToastManager();
  const form = useForm({
    defaultValues,
    onSubmit: async ({ formApi, value }) => {
      const result = await submitRejectTransfer({
        transferId,
        ...getRejectData(value),
      });

      if (!result.ok) {
        formApi.setErrorMap({
          onSubmit: {
            fields: result.error.fieldErrors ?? {},
          },
        });

        if (result.error.formError) {
          addToast({
            description: result.error.formError,
            type: 'error',
          });
        }

        if (result.error.isConflict) {
          await onConflict?.();
        }

        return;
      }

      addToast({
        description: 'Transfer was rejected.',
        type: 'success',
      });

      await onRejected(result.data);
    },
  });

  return { form };
};
