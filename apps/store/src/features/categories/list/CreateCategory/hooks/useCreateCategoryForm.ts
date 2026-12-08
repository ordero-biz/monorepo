import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import type { Category } from '@/lib/domain/categories/types';
import { createCategoryDefaultValues } from '../constants';
import { submitCreateCategory } from '../utils/submitAction';
import type { CreateCategoryFormValues } from '../utils/validations';

type UseCreateCategoryFormArgs = {
  defaultValues?: CreateCategoryFormValues;
  onCreated: (category: Category) => Promise<void> | void;
};

export const useCreateCategoryForm = ({
  defaultValues = createCategoryDefaultValues,
  onCreated,
}: UseCreateCategoryFormArgs) => {
  const { add: addToast } = useToastManager();
  const form = useForm({
    defaultValues,
    onSubmit: async ({ formApi, value }) => {
      const result = await submitCreateCategory(value);

      if (!result.ok) {
        formApi.setErrorMap({
          onSubmit: {
            fields: Object.fromEntries(
              Object.entries(result.error.fieldErrors ?? {}).map(
                ([field, error]) => [
                  field === 'parentId' ? 'parentCategory' : field,
                  error,
                ]
              )
            ),
          },
        });

        if (result.error.formError) {
          addToast({
            description: result.error.formError,
            type: 'error',
          });
        }

        return;
      }

      addToast({
        description: `Category ${result.data.name} was added`,
        type: 'success',
      });

      formApi.reset(defaultValues);
      await onCreated(result.data);
    },
  });

  return {
    form,
  };
};
