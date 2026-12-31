import { createEditableCollection } from '@/lib/components/EditableCollection';
import { validateSurplusEntryField } from '../validations';
import { isBlankSurplusEntry } from './entries';

export const {
  selectErrors,
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapSurplusFieldErrors,
} = createEditableCollection({
  name: 'surplusEntries',
  fields: {
    productVariant: 'validate',
    quantity: 'validate',
    unitCost: 'validate',
    comment: 'editOnly',
  },
  mapField: (field) => field.replace(/^productVariantId$/, 'productVariant'),
  isBlank: isBlankSurplusEntry,
  validate: validateSurplusEntryField,
  mapHeader: (path) => (path === 'warehouseId' ? 'warehouse' : path),
});
