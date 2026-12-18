import { z } from 'zod';
import { CATEGORY_STATUS } from '@/lib/domain/categories/constants';
import type { CategorySelection } from '@/lib/domain/categories/types';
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
