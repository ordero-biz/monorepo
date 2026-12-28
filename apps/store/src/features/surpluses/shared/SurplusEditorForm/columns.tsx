import { createProductColumns } from '@/features/product-entries';
import type { SurplusEntriesProps } from './types';
import { hasOnlyBlankSurplusEntry } from './utils/entries';
import { selectErrors } from './utils/entryCollection';

export const getColumns = createProductColumns<
  SurplusEntriesProps['form']['state'],
  'unitCost'
>({
  name: 'surplusEntries',
  priceField: 'unitCost',
  emptyLabel: 'surplus entry',
  selectEntries: (state) => state.values.surplusEntries,
  selectErrors,
  hasOnlyBlank: hasOnlyBlankSurplusEntry,
});
