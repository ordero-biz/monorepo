import { z } from 'zod';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductStatus } from '@/lib/domain/products/types';
import { getValidationMessage } from '@/lib/utils/form/validation/message';
import type { ValidationArgs } from '@/lib/utils/form/validation/types';
import {
  productVariantBarcodeSchema,
  productVariantNameSchema,
  productVariantSkuSchema,
  validateProductCategory,
  validateProductName,
  validateProductUnitOfMeasurement,
} from '../../../shared/validations';
import {
  PRODUCT_GENERATION_MODE,
  REQUIRED_VARIANT_ATTRIBUTE_MESSAGE,
} from '../constants';
import type {
  ProductGenerationMode,
  ProductGenerationValues,
  ProductVariantsCreationValues,
} from '../types';
import { createDuplicateIndex } from './duplicateIndex';
import {
  getGeneratedProductsCount,
  getSelectedAttributeValueGroups,
} from './productGeneration';

export const productAttributesSchema = z
  .array(z.object({ id: z.number() }))
  .min(1, 'Select at least one attribute.');

export const productVariantAttributeValueIdsSchema = z
  .array(z.number())
  .min(1, REQUIRED_VARIANT_ATTRIBUTE_MESSAGE);

export const productStatusSchema = z.enum(
  [PRODUCT_STATUS.DRAFT, PRODUCT_STATUS.ACTIVE],
  {
    error: 'Product status must be Draft or Active',
  }
);

const variantFields = [
  'name',
  'sku',
  'barcode',
  'status',
  'unitOfMeasurement',
  'attributeValueIds',
] as const;
type ProductVariantField = (typeof variantFields)[number];
type ProductVariantFieldErrors = Partial<
  Record<`productVariants[${number}].${ProductVariantField}`, string>
>;
type ProductTemplateFieldErrors = Partial<Record<'attributeValues', string>>;

export const validateProductStatus = ({
  value,
}: ValidationArgs<ProductStatus>) =>
  getValidationMessage(productStatusSchema, value);

export const canSetVariantStatus = (
  productStatus: ProductStatus,
  value: string | null
): value is ProductStatus =>
  value === PRODUCT_STATUS.DRAFT ||
  (value === PRODUCT_STATUS.ACTIVE && productStatus === PRODUCT_STATUS.ACTIVE);

export const validateProductVariantStatus = ({
  value,
  productStatus,
}: ValidationArgs<ProductStatus> & { productStatus: ProductStatus }) => {
  const statusError = validateProductStatus({ value });
  if (statusError) {
    return statusError;
  }
  if (!canSetVariantStatus(productStatus, value)) {
    return 'Variants can be active only when the product is active';
  }
  return undefined;
};

export const validateProductAttributes = ({
  value,
}: ValidationArgs<ProductGenerationValues['attributes']>) =>
  getValidationMessage(productAttributesSchema, value);

type ValidateSingleVariantAttributeValuesArgs = ValidationArgs<
  Pick<ProductGenerationValues, 'attributes' | 'attributeValues'>
> & {
  generationMode: ProductGenerationMode;
};

export const validateSingleVariantAttributeValues = ({
  generationMode,
  value,
}: ValidateSingleVariantAttributeValuesArgs) => {
  const hasExtraValues =
    generationMode === PRODUCT_GENERATION_MODE.one &&
    getSelectedAttributeValueGroups(
      value.attributes,
      value.attributeValues
    ).some((attributeValues) => attributeValues.length > 1);

  return hasExtraValues
    ? 'A single variant can have only one value per attribute. Remove the extra values or choose Multiple variants.'
    : undefined;
};

type ValidateProductTemplateArgs = ValidationArgs<ProductGenerationValues> & {
  generationMode: ProductGenerationMode;
  maxGeneratedProductVariants: number;
};

type ValidateProductVariantsArgs =
  ValidationArgs<ProductVariantsCreationValues> & {
    requireAttributeValueIds: boolean;
  };

type ValidateProductConfigurationArgs =
  ValidationArgs<ProductVariantsCreationValues> & {
    generationMode: ProductGenerationMode;
  };

export const validateProductTemplate = ({
  generationMode,
  maxGeneratedProductVariants,
  value,
}: ValidateProductTemplateArgs) => {
  const errors: ProductTemplateFieldErrors = {};
  const requiresAttributes = generationMode === PRODUCT_GENERATION_MODE.many;

  if (requiresAttributes && value.attributes.length > 0) {
    const generatedProductsCount = getGeneratedProductsCount(
      value.attributes,
      value.attributeValues
    );

    if (generatedProductsCount === 0) {
      errors.attributeValues = 'Select at least one attribute value.';
    } else if (generatedProductsCount > maxGeneratedProductVariants) {
      errors.attributeValues = `Selected values generate ${generatedProductsCount} products. Select fewer values to generate at most ${maxGeneratedProductVariants}.`;
    }
  }

  const singleVariantError = validateSingleVariantAttributeValues({
    generationMode,
    value,
  });

  if (singleVariantError) {
    errors.attributeValues = singleVariantError;
  }

  return Object.keys(errors).length > 0
    ? {
        fields: errors,
      }
    : undefined;
};

export const validateVariantCell = (
  { value, requireAttributeValueIds }: ValidateProductVariantsArgs,
  duplicates: ReturnType<typeof createDuplicateIndex>,
  index: number,
  field: ProductVariantField
) => {
  const row = value.productVariants[index];
  switch (field) {
    case 'status':
      return validateProductVariantStatus({
        value: row.status,
        productStatus: value.status,
      });
    case 'unitOfMeasurement':
      return validateProductUnitOfMeasurement({ value: row.unitOfMeasurement });
    case 'name':
      return getValidationMessage(productVariantNameSchema, row.name);
    case 'attributeValueIds':
      return (
        (requireAttributeValueIds
          ? getValidationMessage(
              productVariantAttributeValueIdsSchema,
              row.attributeValueIds
            )
          : undefined) ??
        (duplicates.isDuplicate(field, row)
          ? 'Attribute values must be unique across variants'
          : undefined)
      );
    case 'sku':
      return (
        getValidationMessage(productVariantSkuSchema, row.sku) ??
        (duplicates.isDuplicate(field, row)
          ? 'SKU must be unique across variants'
          : undefined)
      );
    case 'barcode':
      return (
        getValidationMessage(productVariantBarcodeSchema, row.barcode) ??
        (duplicates.isDuplicate(field, row)
          ? 'Barcode must be unique across variants'
          : undefined)
      );
  }
};

export const validateProductVariants = (args: ValidateProductVariantsArgs) => {
  const errors: ProductVariantFieldErrors = {};
  const duplicates = createDuplicateIndex(args.value.productVariants);
  // Generated identifiers start empty. Parse each empty column once per
  // submission while still reporting its required error on every affected row.
  const emptyErrors: Partial<Record<'sku' | 'barcode', string>> = {};
  args.value.productVariants.forEach((row, index) => {
    for (const field of variantFields) {
      let error: string | undefined;
      if ((field === 'sku' || field === 'barcode') && row[field] === '') {
        emptyErrors[field] ??= validateVariantCell(
          args,
          duplicates,
          index,
          field
        );
        error = emptyErrors[field];
      } else {
        error = validateVariantCell(args, duplicates, index, field);
      }
      if (error) errors[`productVariants[${index}].${field}`] = error;
    }
  });
  return Object.keys(errors).length ? { fields: errors } : undefined;
};

export const validateProductConfiguration = ({
  generationMode,
  value,
}: ValidateProductConfigurationArgs) => {
  const name = validateProductName({ value: value.name });
  const category = validateProductCategory({ value: value.category });
  const status = validateProductStatus({ value: value.status });
  const variantErrors = validateProductVariants({
    requireAttributeValueIds: generationMode === PRODUCT_GENERATION_MODE.many,
    value,
  });
  const fields = {
    ...(name ? { name } : {}),
    ...(category ? { category } : {}),
    ...(status ? { status } : {}),
    ...variantErrors?.fields,
  };

  return Object.keys(fields).length > 0 ? { fields } : undefined;
};

export const validateSingleProductConfiguration = (
  value: ProductVariantsCreationValues
) =>
  validateProductConfiguration({
    generationMode: PRODUCT_GENERATION_MODE.one,
    value,
  });

export const validateMultipleProductsConfiguration = (
  value: ProductVariantsCreationValues
) =>
  validateProductConfiguration({
    generationMode: PRODUCT_GENERATION_MODE.many,
    value,
  });
