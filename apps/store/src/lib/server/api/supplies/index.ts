import type { ApiResult } from '@ordero/api-types';
import {
  AUTH_TOKEN_COOKIE_NAME,
  parseBackendResponseData,
} from '@ordero/next-api/server';
import { cookies } from 'next/headers';
import type {
  SuppliesListFilter,
  Supply,
  SupplyDetails,
} from '@/lib/domain/supplies/types';
import { getSuppliesSearch } from '@/lib/domain/supplies/url';
import { BACKEND_SUPPLY_PATHS } from '@/lib/server/api/path';
import { fetchBackendResponse } from '@/lib/server/fetch';
import type { PaginatedResponse } from '@/lib/server/types';
import { tokenizePath } from '@/lib/utils/tokenizePath';
import type { PaginationSearchInput } from '@/lib/utils/url';

const fetchSupplyResource = async <T>(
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

export const getServerSupplies = (
  input?: PaginationSearchInput,
  filter?: SuppliesListFilter
) =>
  fetchSupplyResource<PaginatedResponse<Supply>>(
    BACKEND_SUPPLY_PATHS.supplies,
    getSuppliesSearch(input, filter)
  );

export const getServerSupply = (supplyId: string | number) =>
  fetchSupplyResource<SupplyDetails>(
    tokenizePath(BACKEND_SUPPLY_PATHS.supply, { id: supplyId })
  );
