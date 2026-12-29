import { z } from 'zod';
import { getValidationMessage } from '@/lib/utils/form/validation/message';
import type { ValidationArgs } from '@/lib/utils/form/validation/types';
import type { SurplusEntryFormValues, SurplusFormValues } from './types';
import { isBlankSurplusEntry } from './utils/entries';

const createSelectionSchema = (message: string) =>
  z
    .object({ id: z.number({ error: message }).int(message).positive(message) })
    .nullable()
    .refine((value) => value !== null, message);

export const surplusWarehouseSchema =
  createSelectionSchema('Select a warehouse');
export const surplusNumberSchema = z
  .string()
  .trim()
  .min(1, 'Surplus number is required')
  .max(100, 'Surplus number must be at most 100 characters');

export const surplusEntrySchema = z.object({
  productVariant: createSelectionSchema('Select a product'),
  unitOfMeasurement: createSelectionSchema('Select a unit'),
  quantity: z
    .number({ error: 'Quantity must be greater than 0' })
    .positive('Quantity must be greater than 0')
    .refine(
      (value) => Number(value.toFixed(3)) === value,
      'Quantity must have at most 3 decimal places'
    )
    .optional()
    .refine((value) => value !== undefined, 'Quantity is required'),
  unitCost: z
    .number({ error: 'Unit price must be 0 or greater' })
    .min(0, 'Unit price must be 0 or greater')
    .optional()
    .refine((value) => value !== undefined, 'Unit price is required'),
});

export const validateSurplusWarehouse = ({
  value,
}: ValidationArgs<SurplusFormValues['warehouse']>) =>
  getValidationMessage(surplusWarehouseSchema, value);

export const validateSurplusNumber = ({ value }: ValidationArgs<string>) =>
  getValidationMessage(surplusNumberSchema, value);

export type SurplusEntryValidatedField = keyof typeof surplusEntrySchema.shape;

type ValidateSurplusEntryFieldArgs = ValidationArgs<SurplusEntryFormValues> & {
  field: SurplusEntryValidatedField;
};

export const validateSurplusEntryField = ({
  value,
  field,
}: ValidateSurplusEntryFieldArgs) =>
  isBlankSurplusEntry(value)
    ? undefined
    : getValidationMessage(surplusEntrySchema.shape[field], value[field]);
