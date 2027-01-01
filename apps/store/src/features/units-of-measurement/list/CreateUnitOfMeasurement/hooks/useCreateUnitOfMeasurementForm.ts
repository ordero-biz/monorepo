import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { applyMountedFormErrors } from '@/lib/utils/form/error/mapApiFormError';
import { createUnitOfMeasurementDefaultValues } from '../constants';
import { submitCreateUnitOfMeasurement } from '../utils/submitAction';

type UseCreateUnitOfMeasurementFormArgs = {
  onCreated: () => Promise<void> | void;
};

export const useCreateUnitOfMeasurementForm = ({
  onCreated,
}: UseCreateUnitOfMeasurementFormArgs) => {
  const { add: addToast } = useToastManager();
  const form = useForm({
    defaultValues: createUnitOfMeasurementDefaultValues,
    onSubmit: async ({ formApi, value }) => {
      const result = await submitCreateUnitOfMeasurement(value);

      if (!result.ok) {
        applyMountedFormErrors(formApi, result.error, (description) =>
          addToast({ description, type: 'error' })
        );
        return;
      }

      addToast({
        description: `Unit of measurement ${result.data.name} was created`,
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
