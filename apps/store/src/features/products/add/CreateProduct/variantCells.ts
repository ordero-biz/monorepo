import { createCollectionCells } from '@/lib/components/EditableCollection';
import type { ProductVariantsCreationFormApi } from './types';
import { selectVariantErrors } from './utils/variantCollection';

export const createVariantCell = createCollectionCells({
  name: 'productVariants',
  selectEntries: (state: ProductVariantsCreationFormApi['state']) =>
    state.values.productVariants,
  selectErrors: selectVariantErrors,
});
