import { z } from 'zod';
import { getValidationMessage } from '@/lib/utils/form/validation/message';
import type { ValidationArgs } from '@/lib/utils/form/validation/types';

export const surplusUnitCostSchema = z
  .number({ error: 'Unit price must be 0 or greater' })
  .min(0, 'Unit price must be 0 or greater')
  .optional()
  .refine((value) => value !== undefined, 'Unit price is required');

export const validateSurplusUnitCost = ({
  value,
}: ValidationArgs<number | undefined>) =>
  getValidationMessage(surplusUnitCostSchema, value);
