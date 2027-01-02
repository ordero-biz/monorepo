import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import type { ProductGroupDetails } from '@/lib/domain/products/types';
import { applyMountedFormErrors } from '@/lib/utils/form/error/mapApiFormError';
import { getProductDefaultValues } from '../utils/fields';
import { getProductUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateProduct } from '../utils/submitAction';

type UseUpdateProductFormArgs = {
  onNoChanges: () => void;
  onUpdated: () => Promise<void> | void;
  product: ProductGroupDetails;
};

export const useUpdateProductForm = ({
  onNoChanges,
  onUpdated,
  product,
}: UseUpdateProductFormArgs) => {
  const { add: addToast } = useToastManager();
  const form = useForm({
    defaultValues: getProductDefaultValues(product),
    onSubmit: async ({ formApi, value }) => {
      const updateChanges = getProductUpdateChanges({
        formValue: value,
        product,
      });

      if (!updateChanges) {
        onNoChanges();
        return;
      }

      const result = await submitUpdateProduct({
        productId: product.id,
        submitData: updateChanges,
      });

      if (!result.ok) {
        applyMountedFormErrors(formApi, result.error, (description) =>
          addToast({ description, type: 'error' })
        );
        return;
      }

      addToast({
        description: `Product ${result.data.name} was updated`,
        type: 'success',
      });

      await onUpdated();
    },
  });

  return { form };
};
