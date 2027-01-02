import { createEditableCollection } from '@/lib/components/EditableCollection';
import { API_ERROR_MESSAGES } from '@/lib/constants/apiErrorCodes';
import {
  type MappedFormApiError,
  splitMountedFormErrors,
} from '@/lib/utils/form/error/mapApiFormError';
import type { CreateProductVariantValues, ReviewVariant } from '../types';
import { getProductDetailsErrors } from './getProductDetailsErrors';

// Review order is immutable. An attribute edit can change the combination,
// so the identity comes from the original generation slot, never its values.
export const toReviewVariants = (
  variants: CreateProductVariantValues[]
): ReviewVariant[] =>
  variants.map((variant, index) => ({ ...variant, clientId: String(index) }));

// Product-specific rules need peer values and the product status.
export const variantCollection = createEditableCollection<
  'productVariants',
  ReviewVariant,
  never
>({
  name: 'productVariants',
  fields: {
    name: 'editOnly',
    sku: 'editOnly',
    barcode: 'editOnly',
    unitOfMeasurement: 'editOnly',
    status: 'editOnly',
    attributeValueIds: 'editOnly',
    description: 'editOnly',
  },
  isBlank: (_entry: ReviewVariant) => false,
  validate: () => undefined,
  mapField: (field) =>
    field.replace(/^unitOfMeasurementId$/, 'unitOfMeasurement'),
  mapHeader: (path) => path.replace(/^categoryId$/, 'category'),
});

export const mapVariantErrors = (
  variants: ReviewVariant[],
  fieldErrors: Record<string, string>
) =>
  variantCollection.mapFieldErrors({
    currentEntries: variants,
    submittedEntryIds: variants.map((row) => row.clientId),
    fieldErrors,
  });

export const resolveCreateProductFormErrors = ({
  error,
  formApi,
  preserveProductDetailsErrors = false,
  variants,
}: {
  error: MappedFormApiError;
  formApi: Parameters<typeof splitMountedFormErrors>[0];
  preserveProductDetailsErrors?: boolean;
  variants: ReviewVariant[];
}) => {
  const mappedFields = mapVariantErrors(
    variants,
    (error.fieldErrors ?? {}) as Record<string, string>
  );
  const { productVariants: variantErrors, ...headerErrors } = mappedFields;
  const hasRawFieldErrors = Boolean(
    error.fieldErrors && Object.keys(error.fieldErrors).length > 0
  );
  const hasMappedErrors =
    Object.keys(headerErrors).length > 0 || Boolean(variantErrors);
  const initialFormError =
    error.formError ||
    (hasRawFieldErrors && !hasMappedErrors
      ? API_ERROR_MESSAGES.VALIDATION_ERROR
      : undefined);

  const productDetailsErrors = preserveProductDetailsErrors
    ? getProductDetailsErrors(headerErrors as Record<string, string>)
    : {};
  const remainingHeaderErrors = Object.fromEntries(
    Object.entries(headerErrors as Record<string, string>).filter(
      ([field]) => !(field in productDetailsErrors)
    )
  );
  const mountedHeaders = splitMountedFormErrors(formApi, {
    ...(Object.keys(remainingHeaderErrors).length > 0
      ? { fieldErrors: remainingHeaderErrors }
      : {}),
    formError: initialFormError,
  });

  return {
    fields: {
      ...productDetailsErrors,
      ...(mountedHeaders.fieldErrors ?? {}),
      ...(variantErrors ? { productVariants: variantErrors } : {}),
    },
    formError: mountedHeaders.formError,
    productDetailsErrors,
  };
};

export const selectVariantErrors = variantCollection.selectFormErrors;
