import { createEditableCollection } from '@/lib/components/EditableCollection';
import { hasStockItemChanged } from '@/lib/domain/warehouses/stockSelection';
import { validateTransferEntryField } from '../validations';
import { isBlankTransferEntry } from './entries';

export const {
  selectErrors,
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapTransferFieldErrors,
} = createEditableCollection({
  name: 'transferEntries',
  fields: {
    stockItem: 'validate',
    quantity: 'validate',
    comment: 'editOnly',
  },
  revalidateOnChange: { stockItem: ['quantity'] },
  // A quantity rejection applies to one product and unit, independent of its label or stock snapshot.
  invalidateDependentError: (previous, next, field) =>
    field === 'quantity' &&
    hasStockItemChanged(previous.stockItem, next.stockItem),
  mapField: (field) =>
    field.replace(/^(productVariant|unitOfMeasurement)Id$/, 'stockItem'),
  isBlank: isBlankTransferEntry,
  validate: validateTransferEntryField,
  mapHeader: (path) =>
    path.replace(/^(sourceWarehouse|destinationWarehouse)Id$/, '$1'),
});
