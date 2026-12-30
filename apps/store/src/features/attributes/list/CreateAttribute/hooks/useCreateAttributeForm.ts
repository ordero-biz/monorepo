import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { splitMountedFormErrors } from '@/lib/utils/form/error/mapApiFormError';
import { createAttributeDefaultValues } from '../constants';
import { submitCreateAttribute } from '../utils/submitAction';

type UseCreateAttributeFormArgs = {
  onCreated: (attributeId: number) => Promise<void> | void;
};

export const useCreateAttributeForm = ({
  onCreated,
}: UseCreateAttributeFormArgs) => {
  const { add: addToast } = useToastManager();
  const form = useForm({
    defaultValues: createAttributeDefaultValues,
    onSubmit: async ({ formApi, value }) => {
      const result = await submitCreateAttribute(value);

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
        description: `Attribute ${result.data.name} was added`,
        type: 'success',
      });

      formApi.reset();
      await onCreated(result.data.id);
    },
  });

  return {
    form,
  };
};
