import { createEditableCollection } from '@/lib/components/EditableCollection';
import type { ReceiveTransferEntryFormValues } from '../types';
import { validateReceivedQuantity } from '../validations';

export const { selectErrors, editEntry, validateEntries } =
  createEditableCollection({
    name: 'entries',
    fields: { receivedQuantity: 'validate' },
    // Every sent line must be counted. Zero is an explicit count.
    isBlank: (_entry: ReceiveTransferEntryFormValues) => false,
    validate: ({ value }) =>
      validateReceivedQuantity({ value: value.receivedQuantity }),
    mapField: (field) => field,
    mapHeader: (path) => path,
  });
