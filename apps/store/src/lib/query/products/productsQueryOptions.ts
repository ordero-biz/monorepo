import type { ApiResult } from '@ordero/api-types';
import { queryOptions } from '@tanstack/react-query';
import type {
  ProductGroup,
  ProductGroupDetails,
  ProductsListFilter,
  ProductVariantListItem,
} from '@/lib/domain/products/types';
import type { PaginatedResponse } from '@/lib/server/types';
import type { PaginationSearchInput } from '@/lib/utils/url';
import {
  productGroupsQueryKeys,
  productVariantsQueryKeys,
} from './productsQueryKeys';

type ProductGroupsFetcher = (
  input?: PaginationSearchInput,
  filter?: ProductsListFilter
) => Promise<ApiResult<PaginatedResponse<ProductGroup>>>;

type ProductGroupFetcher = (
  productGroupId: string | number
) => Promise<ApiResult<ProductGroupDetails>>;

type ProductVariantsFetcher = (
  input?: PaginationSearchInput,
  filter?: ProductsListFilter
) => Promise<ApiResult<PaginatedResponse<ProductVariantListItem>>>;

const unwrapApiResult = async <T>(request: Promise<ApiResult<T>>) => {
  const result = await request;

  if (!result.ok) {
    throw result.error;
  }

  return result.data;
};

export const productGroupsListQueryOptions = (
  fetchProductGroups: ProductGroupsFetcher,
  input?: PaginationSearchInput,
  filter?: ProductsListFilter
) =>
  queryOptions({
    queryKey: productGroupsQueryKeys.listPage(input, filter),
    queryFn: () => unwrapApiResult(fetchProductGroups(input, filter)),
  });

export const productGroupQueryOptions = (
  productGroupId: string | number,
  fetchProductGroup: ProductGroupFetcher
) =>
  queryOptions({
    queryKey: productGroupsQueryKeys.detail(productGroupId),
    queryFn: () => unwrapApiResult(fetchProductGroup(productGroupId)),
  });

export const productVariantsListQueryOptions = (
  fetchProductVariants: ProductVariantsFetcher,
  input?: PaginationSearchInput,
  filter?: ProductsListFilter
) =>
  queryOptions({
    queryKey: productVariantsQueryKeys.listPage(input, filter),
    queryFn: () => unwrapApiResult(fetchProductVariants(input, filter)),
  });
