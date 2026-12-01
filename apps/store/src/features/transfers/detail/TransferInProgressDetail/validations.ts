import { z } from 'zod';
import { getValidationMessage } from '@/lib/utils/form/validation/message';
import type { ValidationArgs } from '@/lib/utils/form/validation/types';

export const receivedQuantitySchema = z
  .number({ error: 'Received quantity is required' })
  .optional()
  .refine((value) => value !== undefined, 'Received quantity is required')
  .refine(
    (value) => value === undefined || (Number.isInteger(value) && value >= 0),
    'Received quantity must be a whole number of 0 or more'
  );

export const validateReceivedQuantity = ({
  value,
}: ValidationArgs<number | undefined>) =>
  getValidationMessage(receivedQuantitySchema, value);
