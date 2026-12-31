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
  CreateProductVariantValues,
  ProductGenerationMode,
  ProductGenerationValues,
  ProductVariantsCreationValues,
} from '../types';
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

type ProductVariantField =
  | 'attributeValueIds'
  | 'barcode'
  | 'name'
  | 'sku'
  | 'status'
  | 'unitOfMeasurement';

type ProductVariantTextField = 'barcode' | 'name' | 'sku';

type ProductVariantUniqueField = 'barcode' | 'sku';

type ProductVariantFieldPath =
  `productVariants[${number}].${ProductVariantField}`;

type ProductVariantFieldErrors = Partial<
  Record<ProductVariantFieldPath, string>
>;

type ProductTemplateFieldErrors = Partial<Record<'attributeValues', string>>;

const getDuplicateVariantFieldIndexes = ({
  fieldName,
  productVariants,
}: {
  fieldName: ProductVariantUniqueField;
  productVariants: CreateProductVariantValues[];
}) => {
  const firstIndexByValue = new Map<string, number>();
  const duplicateIndexes = new Set<number>();

  productVariants.forEach((productVariant, index) => {
    const value = productVariant[fieldName].trim();

    if (!value) {
      return;
    }

    const firstIndex = firstIndexByValue.get(value);

    if (firstIndex === undefined) {
      firstIndexByValue.set(value, index);
      return;
    }

    duplicateIndexes.add(firstIndex);
    duplicateIndexes.add(index);
  });

  return duplicateIndexes;
};

const getAttributeValueIdsKey = (attributeValueIds: number[]) =>
  [...new Set(attributeValueIds)]
    .sort((firstId, secondId) => firstId - secondId)
    .join('|');

const getDuplicateAttributeValueIndexes = (
  productVariants: CreateProductVariantValues[]
) => {
  const firstIndexByValue = new Map<string, number>();
  const duplicateIndexes = new Set<number>();

  productVariants.forEach((productVariant, index) => {
    if (productVariant.attributeValueIds.length === 0) {
      return;
    }

    const value = getAttributeValueIdsKey(productVariant.attributeValueIds);
    const firstIndex = firstIndexByValue.get(value);

    if (firstIndex === undefined) {
      firstIndexByValue.set(value, index);
      return;
    }

    duplicateIndexes.add(firstIndex);
    duplicateIndexes.add(index);
  });

  return duplicateIndexes;
};

const addProductVariantFieldErrors = ({
  duplicateIndexes = new Set<number>(),
  errors,
  fieldName,
  productVariants,
  requiredSchema,
  uniqueMessage,
}: {
  duplicateIndexes?: Set<number>;
  errors: ProductVariantFieldErrors;
  fieldName: ProductVariantTextField;
  productVariants: CreateProductVariantValues[];
  requiredSchema: z.ZodString;
  uniqueMessage?: string;
}) => {
  productVariants.forEach((productVariant, index) => {
    const fieldPath = `productVariants[${index}].${fieldName}` as const;
    const requiredMessage = getValidationMessage(
      requiredSchema,
      productVariant[fieldName]
    );

    if (requiredMessage) {
      errors[fieldPath] = requiredMessage;
      return;
    }

    if (uniqueMessage && duplicateIndexes.has(index)) {
      errors[fieldPath] = uniqueMessage;
    }
  });
};

const addProductVariantAttributeValueErrors = ({
  duplicateIndexes,
  errors,
  productVariants,
  requireAttributeValueIds,
}: {
  duplicateIndexes: Set<number>;
  errors: ProductVariantFieldErrors;
  productVariants: CreateProductVariantValues[];
  requireAttributeValueIds: boolean;
}) => {
  productVariants.forEach((productVariant, index) => {
    const fieldPath = `productVariants[${index}].attributeValueIds` as const;

    if (requireAttributeValueIds) {
      const validationMessage = getValidationMessage(
        productVariantAttributeValueIdsSchema,
        productVariant.attributeValueIds
      );

      if (validationMessage) {
        errors[fieldPath] = validationMessage;
        return;
      }
    }

    if (duplicateIndexes.has(index)) {
      errors[fieldPath] = 'Attribute values must be unique across variants';
    }
  });
};

export const validateProductStatus = ({
  value,
}: ValidationArgs<ProductStatus>) =>
  getValidationMessage(productStatusSchema, value);

export const validateProductVariantStatus = ({
  value,
  productStatus,
}: ValidationArgs<ProductStatus> & { productStatus: ProductStatus }) => {
  const statusError = validateProductStatus({ value });
  if (statusError) {
    return statusError;
  }
  if (
    productStatus === PRODUCT_STATUS.DRAFT &&
    value === PRODUCT_STATUS.ACTIVE
  ) {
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

export const validateProductVariants = ({
  requireAttributeValueIds,
  value,
}: ValidateProductVariantsArgs) => {
  const errors: ProductVariantFieldErrors = {};
  value.productVariants.forEach((variant, index) => {
    const error = validateProductVariantStatus({
      value: variant.status,
      productStatus: value.status,
    });
    if (error) {
      errors[`productVariants[${index}].status`] = error;
    }
    const unitError = validateProductUnitOfMeasurement({
      value: variant.unitOfMeasurement,
    });
    if (unitError) {
      errors[`productVariants[${index}].unitOfMeasurement`] = unitError;
    }
  });
  const barcodeDuplicateIndexes = getDuplicateVariantFieldIndexes({
    fieldName: 'barcode',
    productVariants: value.productVariants,
  });
  const skuDuplicateIndexes = getDuplicateVariantFieldIndexes({
    fieldName: 'sku',
    productVariants: value.productVariants,
  });
  const attributeValueDuplicateIndexes = getDuplicateAttributeValueIndexes(
    value.productVariants
  );
  addProductVariantAttributeValueErrors({
    duplicateIndexes: attributeValueDuplicateIndexes,
    errors,
    productVariants: value.productVariants,
    requireAttributeValueIds,
  });
  addProductVariantFieldErrors({
    errors,
    fieldName: 'name',
    productVariants: value.productVariants,
    requiredSchema: productVariantNameSchema,
  });
  addProductVariantFieldErrors({
    duplicateIndexes: barcodeDuplicateIndexes,
    errors,
    fieldName: 'barcode',
    productVariants: value.productVariants,
    requiredSchema: productVariantBarcodeSchema,
    uniqueMessage: 'Barcode must be unique across variants',
  });
  addProductVariantFieldErrors({
    duplicateIndexes: skuDuplicateIndexes,
    errors,
    fieldName: 'sku',
    productVariants: value.productVariants,
    requiredSchema: productVariantSkuSchema,
    uniqueMessage: 'SKU must be unique across variants',
  });

  return Object.keys(errors).length > 0
    ? {
        fields: errors,
      }
    : undefined;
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
