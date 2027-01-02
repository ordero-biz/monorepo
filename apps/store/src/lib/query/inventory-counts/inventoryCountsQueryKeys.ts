import type { InventoryCountsListFilter } from '@/lib/domain/inventory-counts/types';
import type { PaginationSearchInput } from '@/lib/utils/url';

export const inventoryCountsQueryKeys = {
  list: ['inventory-counts', 'list'] as const,
  listPage: (
    input?: PaginationSearchInput,
    filter?: InventoryCountsListFilter
  ) => [...inventoryCountsQueryKeys.list, input ?? {}, filter ?? {}] as const,
  detail: (inventoryCountId: string | number) =>
    ['inventory-counts', 'detail', String(inventoryCountId)] as const,
};
