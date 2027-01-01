import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { splitMountedFormErrors } from '@/lib/utils/form/error/mapApiFormError';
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
