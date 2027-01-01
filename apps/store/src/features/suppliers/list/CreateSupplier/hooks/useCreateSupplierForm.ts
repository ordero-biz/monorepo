import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { applyMountedFormErrors } from '@/lib/utils/form/error/mapApiFormError';
import { createSupplierDefaultValues } from '../constants';
import { submitCreateSupplier } from '../utils/submitAction';

type UseCreateSupplierFormArgs = {
  onCreated: () => Promise<void> | void;
};

export const useCreateSupplierForm = ({
  onCreated,
}: UseCreateSupplierFormArgs) => {
  const { add: addToast } = useToastManager();
  const form = useForm({
    defaultValues: createSupplierDefaultValues,
    onSubmit: async ({ formApi, value }) => {
      const result = await submitCreateSupplier(value);

      if (!result.ok) {
        applyMountedFormErrors(formApi, result.error, (description) =>
          addToast({ description, type: 'error' })
        );
        return;
      }

      addToast({
        description: `Supplier ${result.data.name} was created`,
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
