import { createEditableCollection } from '@/lib/components/EditableCollection';
import type { SurplusUnitCostFormValues } from '../types';
import { validateSurplusUnitCost } from '../validations';

export const { selectErrors, editEntry, validateEntries } =
  createEditableCollection({
    name: 'surpluses',
    fields: { surplusUnitCost: 'validate' },
    // Every surplus requires a price, including rows with no preview.
    isBlank: (_row: SurplusUnitCostFormValues) => false,
    validate: ({ value }) =>
      validateSurplusUnitCost({ value: value.surplusUnitCost }),
    mapField: (field) => field,
    mapHeader: (path) => path,
  });
