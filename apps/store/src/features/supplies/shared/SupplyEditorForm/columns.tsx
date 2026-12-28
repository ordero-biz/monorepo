import { createProductColumns } from '@/features/product-entries';
import type { SupplyEntriesProps } from './types';
import { hasOnlyBlankSupplyEntry } from './utils/entries';
import { selectErrors } from './utils/entryCollection';

export const getColumns = createProductColumns<
  SupplyEntriesProps['form']['state'],
  'unitPrice'
>({
  name: 'supplyEntries',
  priceField: 'unitPrice',
  emptyLabel: 'supply entry',
  selectEntries: (state) => state.values.supplyEntries,
  selectErrors,
  hasOnlyBlank: hasOnlyBlankSupplyEntry,
});
