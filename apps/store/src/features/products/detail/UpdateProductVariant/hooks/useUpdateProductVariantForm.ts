import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import type { ProductVariant } from '@/lib/domain/products/types';
import { getProductVariantDefaultValues } from '../utils/fields';
import { getProductVariantUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateProductVariant } from '../utils/submitAction';

type UseUpdateProductVariantFormArgs = {
  onNoChanges: () => void;
  onUpdated: () => Promise<void> | void;
  variant: ProductVariant;
};

export const useUpdateProductVariantForm = ({
  onNoChanges,
  onUpdated,
  variant,
}: UseUpdateProductVariantFormArgs) => {
  const { add: addToast } = useToastManager();
  const [baselineVariant] = useState(variant);
  const form = useForm({
    defaultValues: getProductVariantDefaultValues(baselineVariant),
    onSubmitInvalid: ({ formApi }) => {
      void formApi.validateAllFields('submit');
    },
    onSubmit: async ({ formApi, value }) => {
      const updateChanges = getProductVariantUpdateChanges({
        formValue: value,
        variant: baselineVariant,
      });

      if (!updateChanges) {
        onNoChanges();
        return;
      }

      const result = await submitUpdateProductVariant({
        submitData: updateChanges,
        variantId: baselineVariant.id,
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

        return;
      }

      addToast({
        description: `Variant ${result.data.name} was updated`,
        type: 'success',
      });

      await onUpdated();
    },
  });

  return { form };
};
