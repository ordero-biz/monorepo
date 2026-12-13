import { z } from 'zod';
import { getValidationMessage } from '@/lib/utils/form/validation/message';
import type { ValidationArgs } from '@/lib/utils/form/validation/types';
import type { LossEntryFormValues, LossFormValues } from './types';
import { isBlankLossEntry } from './utils/entries';

const createSelectionSchema = (message: string) =>
  z
    .object({ id: z.number({ error: message }).int(message).positive(message) })
    .nullable()
    .refine((value) => value !== null, message);

export const lossWarehouseSchema = createSelectionSchema('Select a warehouse');

export const lossNumberSchema = z
  .string()
  .trim()
  .min(1, 'Loss number is required')
  .max(100, 'Loss number must be at most 100 characters');

export const lossEntryQuantitySchema = z
  .number({ error: 'Quantity must be greater than 0' })
  .positive('Quantity must be greater than 0')
  .refine(
    (value) => Number(value.toFixed(3)) === value,
    'Quantity must have at most 3 decimal places'
  )
  .optional()
  .refine((value) => value !== undefined, 'Quantity is required');

export const validateLossWarehouse = ({
  value,
}: ValidationArgs<LossFormValues['warehouse']>) =>
  getValidationMessage(lossWarehouseSchema, value);

export const validateLossNumber = ({ value }: ValidationArgs<string>) =>
  getValidationMessage(lossNumberSchema, value);

export type LossEntryValidatedField = 'stockItem' | 'quantity';

type ValidateLossEntryFieldArgs = ValidationArgs<LossEntryFormValues> & {
  field: LossEntryValidatedField;
};

export const validateLossEntryField = ({
  value,
  field,
}: ValidateLossEntryFieldArgs) => {
  // A fully empty row is the placeholder for the next product and is skipped.
  if (isBlankLossEntry(value)) {
    return undefined;
  }

  if (field === 'stockItem') {
    return value.stockItem ? undefined : 'Select a product';
  }

  const message = getValidationMessage(lossEntryQuantitySchema, value.quantity);
  if (message) {
    return message;
  }

  const available = value.stockItem?.available;
  return available !== undefined && (value.quantity ?? 0) > available
    ? `Only ${available} available`
    : undefined;
};
