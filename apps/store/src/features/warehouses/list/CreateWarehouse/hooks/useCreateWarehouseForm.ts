import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { splitMountedFormErrors } from '@/lib/utils/form/error/mapApiFormError';
import { createWarehouseDefaultValues } from '../constants';
import { submitCreateWarehouse } from '../utils/submitAction';

type UseCreateWarehouseFormArgs = {
  onCreated: () => Promise<void> | void;
};

export const useCreateWarehouseForm = ({
  onCreated,
}: UseCreateWarehouseFormArgs) => {
  const { add: addToast } = useToastManager();
  const form = useForm({
    defaultValues: createWarehouseDefaultValues,
    onSubmit: async ({ formApi, value }) => {
      const result = await submitCreateWarehouse(value);

      if (!result.ok) {
        const { fieldErrors, formError } = splitMountedFormErrors(
          formApi,
          result.error
        );

        formApi.setErrorMap({
          onSubmit: {
            fields: fieldErrors ?? {},
          },
        });

        if (formError) {
          addToast({
            description: formError,
            type: 'error',
          });
        }

        return;
      }

      addToast({
        description: `Warehouse ${result.data.name} was created`,
        type: 'success',
      });

      formApi.reset();
      await onCreated();
    },
  });

  return {
    form,
  };
};
