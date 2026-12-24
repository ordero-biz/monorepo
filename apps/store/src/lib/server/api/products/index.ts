import type { ApiResult } from '@ordero/api-types';
import {
  AUTH_TOKEN_COOKIE_NAME,
  parseBackendResponseData,
} from '@ordero/next-api/server';
import { cookies } from 'next/headers';
import type {
  ProductGroup,
  ProductGroupDetails,
  ProductsListFilter,
  ProductVariantListItem,
} from '@/lib/domain/products/types';
import { getProductsSearch } from '@/lib/domain/products/url';
import { BACKEND_PRODUCT_PATHS } from '@/lib/server/api/path';
import { fetchBackendResponse } from '@/lib/server/fetch';
import type { PaginatedResponse } from '@/lib/server/types';
import { tokenizePath } from '@/lib/utils/tokenizePath';
import type { PaginationSearchInput } from '@/lib/utils/url';

const getServerToken = async () =>
  (await cookies()).get(AUTH_TOKEN_COOKIE_NAME)?.value;

const fetchProductResource = async <T>(
  path: string,
  search?: string
): Promise<ApiResult<T>> => {
  const token = await getServerToken();

  if (!token) {
    return {
      ok: false,
      error: {
        status: 401,
        message: 'Authentication required.',
      },
    };
  }

  const result = await fetchBackendResponse({
    path,
    search,
    token,
    init: {
      method: 'GET',
    },
  });

  if (!result.ok) {
    return result;
  }

  return {
    ok: true,
    data: await parseBackendResponseData<T>(result.data),
  };
};

export const getServerProductVariants = (
  input?: PaginationSearchInput,
  filter?: ProductsListFilter
) =>
  fetchProductResource<PaginatedResponse<ProductVariantListItem>>(
    BACKEND_PRODUCT_PATHS.productVariants,
    getProductsSearch(input, filter)
  );

export const getServerProductGroups = (
  input?: PaginationSearchInput,
  filter?: ProductsListFilter
) =>
  fetchProductResource<PaginatedResponse<ProductGroup>>(
    BACKEND_PRODUCT_PATHS.productGroups,
    getProductsSearch(input, filter)
  );

export const getServerProductGroup = (productGroupId: string | number) =>
  fetchProductResource<ProductGroupDetails>(
    tokenizePath(BACKEND_PRODUCT_PATHS.productGroup, { id: productGroupId })
  );
