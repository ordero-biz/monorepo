import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import type { ProductGroup } from '@/lib/domain/products/types';
import type { UpdateProductValues } from '../types';
import { getProductUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateProduct } from '../utils/submitAction';

type UseUpdateProductFormArgs = {
  onNoChanges: () => void;
  onUpdated: () => Promise<void> | void;
  product: ProductGroup;
};

const getProductDefaultValues = (
  product: ProductGroup
): UpdateProductValues => ({
  category: {
    id: product.category.id,
    name: product.category.name,
  },
  description: product.description ?? '',
  name: product.name,
});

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
        formApi.setErrorMap({
          onSubmit: {
            fields: Object.fromEntries(
              Object.entries(result.error.fieldErrors ?? {}).map(
                ([field, error]) => [
                  field === 'categoryId' ? 'category' : field,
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
        description: `Product ${result.data.name} was updated`,
        type: 'success',
      });

      await onUpdated();
    },
  });

  return { form };
};
