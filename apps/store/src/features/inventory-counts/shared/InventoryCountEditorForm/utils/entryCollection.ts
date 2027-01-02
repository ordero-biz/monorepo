import { createEditableCollection } from '@/lib/components/EditableCollection';
import { validateInventoryCountEntryField } from '../validations';
import { isBlankInventoryCountEntry } from './entries';

export const {
  selectErrors,
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapInventoryCountFieldErrors,
} = createEditableCollection({
  name: 'inventoryCountEntries',
  fields: {
    stockItem: 'validate',
    actualQuantity: 'validate',
    comment: 'editOnly',
  },
  mapField: (field) => field.replace(/^productVariantId$/, 'stockItem'),
  isBlank: isBlankInventoryCountEntry,
  validate: validateInventoryCountEntryField,
  mapHeader: (path) => (path === 'warehouseId' ? 'warehouse' : path),
});
