import { z } from 'zod';
import { CATEGORY_STATUS } from '@/lib/domain/categories/constants';
import type { CategorySelection } from '@/lib/domain/categories/types';
import { UNIT_OF_MEASUREMENT_STATUS } from '@/lib/domain/units-of-measurement/constants';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';
import { getValidationMessage } from '@/lib/utils/form/validation/message';
import type { ValidationArgs } from '@/lib/utils/form/validation/types';

export const productNameSchema = z
  .string()
  .trim()
  .min(1, 'Product name is required');

export const productVariantNameSchema = z
  .string()
  .trim()
  .min(1, 'Product variant name is required');

export const productVariantSkuSchema = z
  .string()
  .trim()
  .min(1, 'SKU is required');

export const productVariantBarcodeSchema = z
  .string()
  .trim()
  .min(1, 'Barcode is required');

export const productCategorySchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    status: z.enum([CATEGORY_STATUS.DRAFT, CATEGORY_STATUS.ACTIVE]).optional(),
  })
  .nullable()
  .refine((value) => value !== null, 'Category is required')
  .refine(
    (value) => value?.status !== CATEGORY_STATUS.DRAFT,
    'Activate this category before using it for a product'
  );

export const productUnitOfMeasurementSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    symbol: z.string().nullable().optional(),
    status: z
      .enum([
        UNIT_OF_MEASUREMENT_STATUS.DRAFT,
        UNIT_OF_MEASUREMENT_STATUS.ACTIVE,
      ])
      .optional(),
  })
  .nullable()
  .refine((value) => value !== null, 'Unit of measurement is required')
  .refine(
    (value) => value?.status !== UNIT_OF_MEASUREMENT_STATUS.DRAFT,
    'Activate this unit of measurement before using it for a product'
  );

export const validateProductName = ({ value }: ValidationArgs<string>) =>
  getValidationMessage(productNameSchema, value);

export const validateProductVariantName = ({ value }: ValidationArgs<string>) =>
  getValidationMessage(productVariantNameSchema, value);

export const validateProductVariantSku = ({ value }: ValidationArgs<string>) =>
  getValidationMessage(productVariantSkuSchema, value);

export const validateProductVariantBarcode = ({
  value,
}: ValidationArgs<string>) =>
  getValidationMessage(productVariantBarcodeSchema, value);

export const validateProductCategory = ({
  value,
}: ValidationArgs<CategorySelection | null>) =>
  getValidationMessage(productCategorySchema, value);

export const validateProductUnitOfMeasurement = ({
  value,
}: ValidationArgs<UnitOfMeasurementSelection | null>) => {
  if (
    value !== null &&
    Number.isInteger(value.id) &&
    value.id > 0 &&
    typeof value.name === 'string' &&
    (value.symbol === undefined ||
      value.symbol === null ||
      typeof value.symbol === 'string') &&
    value.status === UNIT_OF_MEASUREMENT_STATUS.ACTIVE
  ) {
    return undefined;
  }

  return getValidationMessage(productUnitOfMeasurementSchema, value);
};
