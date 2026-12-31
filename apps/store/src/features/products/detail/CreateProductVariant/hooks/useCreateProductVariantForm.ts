import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';
import { getCreateProductVariantDefaultValues } from '../constants';
import { submitCreateProductVariant } from '../utils/submitAction';

type UseCreateProductVariantFormArgs = {
  defaultUnitOfMeasurement?: UnitOfMeasurementSelection | null;
  onCreated: (variantId?: number) => Promise<void> | void;
  productId: number;
};

export const useCreateProductVariantForm = ({
  defaultUnitOfMeasurement = null,
  onCreated,
  productId,
}: UseCreateProductVariantFormArgs) => {
  const { add: addToast } = useToastManager();
  const form = useForm({
    defaultValues: getCreateProductVariantDefaultValues(
      defaultUnitOfMeasurement
    ),
    onSubmitInvalid: ({ formApi }) => {
      void formApi.validateAllFields('submit');
    },
    onSubmit: async ({ formApi, value }) => {
      const result = await submitCreateProductVariant({
        productId,
        values: value,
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
        description: `Variant ${value.name.trim()} was created`,
        type: 'success',
      });

      await onCreated(result.data?.id);
    },
  });

  return { form };
};
