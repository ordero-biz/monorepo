import { createEditableCollection } from '@/lib/components/EditableCollection';
import { validateSupplyEntryField } from '../validations';
import { isBlankSupplyEntry } from './entries';

export const {
  selectErrors,
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapSupplyFieldErrors,
} = createEditableCollection({
  name: 'supplyEntries',
  fields: {
    productVariant: 'validate',
    unitOfMeasurement: 'validate',
    quantity: 'validate',
    unitPrice: 'validate',
    comment: 'editOnly',
  },
  mapField: (field) =>
    field.replace(/^(productVariant|unitOfMeasurement)Id$/, '$1'),
  isBlank: isBlankSupplyEntry,
  validate: validateSupplyEntryField,
  mapHeader: (path) => path.replace(/^(supplier|warehouse)Id$/, '$1'),
});
