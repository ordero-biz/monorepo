import { z } from 'zod';
import { getValidationMessage } from '@/lib/utils/form/validation/message';
import type { ValidationArgs } from '@/lib/utils/form/validation/types';
import type {
  InventoryCountEntryFormValues,
  InventoryCountFormValues,
} from './types';
import { isBlankInventoryCountEntry } from './utils/entries';

const createSelectionSchema = (message: string) =>
  z
    .object({ id: z.number({ error: message }).int(message).positive(message) })
    .nullable()
    .refine((value) => value !== null, message);

export const inventoryCountWarehouseSchema =
  createSelectionSchema('Select a warehouse');

export const inventoryCountNumberSchema = z
  .string()
  .trim()
  .min(1, 'Count number is required')
  .max(255, 'Count number must be at most 255 characters');

export const inventoryCountEntryActualQuantitySchema = z
  .number({ error: 'Quantity must be 0 or greater' })
  .min(0, 'Quantity must be 0 or greater')
  .int('Quantity must be a whole number')
  .optional();

export const validateInventoryCountWarehouse = ({
  value,
}: ValidationArgs<InventoryCountFormValues['warehouse']>) =>
  getValidationMessage(inventoryCountWarehouseSchema, value);

export const validateInventoryCountNumber = ({
  value,
}: ValidationArgs<string>) =>
  getValidationMessage(inventoryCountNumberSchema, value);

export type InventoryCountEntryValidatedField = 'stockItem' | 'actualQuantity';

type ValidateInventoryCountEntryFieldArgs =
  ValidationArgs<InventoryCountEntryFormValues> & {
    field: InventoryCountEntryValidatedField;
  };

export const validateInventoryCountEntryField = ({
  value,
  field,
}: ValidateInventoryCountEntryFieldArgs) => {
  // A fully empty row is the placeholder for the next product and is skipped.
  if (isBlankInventoryCountEntry(value)) {
    return undefined;
  }

  if (field === 'stockItem') {
    return value.stockItem ? undefined : 'Select a product';
  }

  return getValidationMessage(
    inventoryCountEntryActualQuantitySchema,
    value.actualQuantity
  );
};
