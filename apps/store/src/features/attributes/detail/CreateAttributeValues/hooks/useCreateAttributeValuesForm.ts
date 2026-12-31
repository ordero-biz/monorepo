import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import type { AttributeStatus } from '@/lib/domain/attributes/types';
import { splitMountedFormErrors } from '@/lib/utils/form/error/mapApiFormError';
import { createAttributeValuesDefaultValues } from '../constants';
import { submitCreateAttributeValues } from '../utils/submitAction';

type UseCreateAttributeValuesFormArgs = {
  attributeId: string | number;
  attributeStatus: AttributeStatus;
  onAdded: () => Promise<void> | void;
};

export const useCreateAttributeValuesForm = ({
  attributeId,
  attributeStatus,
  onAdded,
}: UseCreateAttributeValuesFormArgs) => {
  const { add: addToast } = useToastManager();
  const form = useForm({
    defaultValues: createAttributeValuesDefaultValues,
    onSubmit: async ({ formApi, value }) => {
      const result = await submitCreateAttributeValues({
        attributeId,
        attributeStatus,
        value,
      });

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
        description: 'Attribute values were added',
        type: 'success',
      });

      formApi.reset();
      await onAdded();
    },
  });

  return {
    form,
  };
};
