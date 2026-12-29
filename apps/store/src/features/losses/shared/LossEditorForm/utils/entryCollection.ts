import { createEditableCollection } from '@/lib/components/EditableCollection';
import { validateLossEntryField } from '../validations';
import { getStockItemKey, isBlankLossEntry } from './entries';

export const {
  selectErrors,
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapLossFieldErrors,
} = createEditableCollection({
  name: 'lossEntries',
  fields: {
    stockItem: 'validate',
    quantity: 'validate',
    comment: 'editOnly',
  },
  revalidateOnChange: { stockItem: ['quantity'] },
  // A quantity rejection applies to one product and unit, independent of its label or stock snapshot.
  invalidateDependentError: (previous, next, field) =>
    field === 'quantity' &&
    (previous.stockItem && getStockItemKey(previous.stockItem)) !==
      (next.stockItem && getStockItemKey(next.stockItem)),
  mapField: (field) =>
    field.replace(/^(productVariant|unitOfMeasurement)Id$/, 'stockItem'),
  isBlank: isBlankLossEntry,
  validate: validateLossEntryField,
  mapHeader: (path) => (path === 'warehouseId' ? 'warehouse' : path),
});
