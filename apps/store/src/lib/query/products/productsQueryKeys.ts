import type { ProductsListFilter } from '@/lib/domain/products/types';
import type { PaginationSearchInput } from '@/lib/utils/url';

export const productGroupsQueryKeys = {
  details: ['product-groups', 'detail'] as const,
  detail: (productGroupId: string | number) =>
    [...productGroupsQueryKeys.details, String(productGroupId)] as const,
  list: ['product-groups', 'list'] as const,
  listPage: (input?: PaginationSearchInput, filter?: ProductsListFilter) =>
    [...productGroupsQueryKeys.list, input ?? {}, filter ?? {}] as const,
};

export const productVariantsQueryKeys = {
  list: ['product-variants', 'list'] as const,
  listPage: (input?: PaginationSearchInput, filter?: ProductsListFilter) =>
    [...productVariantsQueryKeys.list, input ?? {}, filter ?? {}] as const,
  options: () => [...productVariantsQueryKeys.list, 'options'] as const,
};
