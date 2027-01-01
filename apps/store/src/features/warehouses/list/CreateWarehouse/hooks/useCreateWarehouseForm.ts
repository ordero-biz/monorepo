import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { applyMountedFormErrors } from '@/lib/utils/form/error/mapApiFormError';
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
        applyMountedFormErrors(formApi, result.error, (description) =>
          addToast({ description, type: 'error' })
        );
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
