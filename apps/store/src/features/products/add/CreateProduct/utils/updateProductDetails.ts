import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type {
  ProductCommonValues,
  ProductVariantsCreationFormApi,
} from '../types';
import { variantCollection } from './variantCollection';

type UpdateProductDetailsArgs = {
  form: ProductVariantsCreationFormApi;
  values: ProductCommonValues;
};

export const updateProductDetails = ({
  form,
  values,
}: UpdateProductDetailsArgs) => {
  const appliedFields: (keyof ProductCommonValues)[] = [
    'name',
    'category',
    'description',
    'status',
  ];

  if (values.status === PRODUCT_STATUS.DRAFT) {
    // The editor explicitly confirms this change before applying its snapshot.
    // Update variants first so validation never sees Draft with Active variants.
    const variants = form.getFieldValue('productVariants');
    if (variants.some((variant) => variant.status === PRODUCT_STATUS.ACTIVE)) {
      form.setFieldValue(
        'productVariants',
        variants.map((variant) =>
          variant.status === PRODUCT_STATUS.ACTIVE
            ? { ...variant, status: PRODUCT_STATUS.DRAFT }
            : variant
        ),
        { dontValidate: true }
      );
      variantCollection.clearFieldErrors(
        form,
        'status',
        variants
          .filter((v) => v.status === PRODUCT_STATUS.ACTIVE)
          .map((v) => v.clientId)
      );
    }
  }
  form.setFieldValue('name', values.name);
  form.setFieldValue('category', values.category);
  form.setFieldValue('description', values.description);
  form.setFieldValue('status', values.status);

  // Preserve errors for variant fields whose values were not applied.
  appliedFields.forEach((name) => {
    form.setFieldMeta(name, (meta) => ({
      ...meta,
      errorMap: { ...meta.errorMap, onSubmit: undefined },
    }));
  });
};
