import type { ApiResult } from '@ordero/api-types';
import {
  AUTH_TOKEN_COOKIE_NAME,
  parseBackendResponseData,
} from '@ordero/next-api/server';
import { cookies } from 'next/headers';
import type {
  InventoryCount,
  InventoryCountDetails,
  InventoryCountsListFilter,
} from '@/lib/domain/inventory-counts/types';
import { getInventoryCountsSearch } from '@/lib/domain/inventory-counts/url';
import { BACKEND_INVENTORY_COUNT_PATHS } from '@/lib/server/api/path';
import { fetchBackendResponse } from '@/lib/server/fetch';
import type { PaginatedResponse } from '@/lib/server/types';
import { tokenizePath } from '@/lib/utils/tokenizePath';
import type { PaginationSearchInput } from '@/lib/utils/url';

const fetchInventoryCountResource = async <T>(
  path: string,
  search?: string
): Promise<ApiResult<T>> => {
  const token = (await cookies()).get(AUTH_TOKEN_COOKIE_NAME)?.value;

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

export const getServerInventoryCounts = (
  input?: PaginationSearchInput,
  filter?: InventoryCountsListFilter
) =>
  fetchInventoryCountResource<PaginatedResponse<InventoryCount>>(
    BACKEND_INVENTORY_COUNT_PATHS.inventoryCounts,
    getInventoryCountsSearch(input, filter)
  );

export const getServerInventoryCount = (inventoryCountId: string | number) =>
  fetchInventoryCountResource<InventoryCountDetails>(
    tokenizePath(BACKEND_INVENTORY_COUNT_PATHS.inventoryCount, {
      id: inventoryCountId,
    })
  );
