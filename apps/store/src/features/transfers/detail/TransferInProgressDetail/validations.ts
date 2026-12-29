import { z } from 'zod';
import { getValidationMessage } from '@/lib/utils/form/validation/message';
import type { ValidationArgs } from '@/lib/utils/form/validation/types';

export const receivedQuantitySchema = z
  .number({ error: 'Received quantity is required' })
  .min(0, 'Received quantity must be 0 or more')
  .refine(
    (value) => Number(value.toFixed(3)) === value,
    'Received quantity must have at most 3 decimal places'
  )
  .optional()
  .refine((value) => value !== undefined, 'Received quantity is required');

export const validateReceivedQuantity = ({
  value,
}: ValidationArgs<number | undefined>) =>
  getValidationMessage(receivedQuantitySchema, value);
