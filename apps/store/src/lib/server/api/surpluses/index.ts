import type { ApiResult } from '@ordero/api-types';
import {
  AUTH_TOKEN_COOKIE_NAME,
  parseBackendResponseData,
} from '@ordero/next-api/server';
import { cookies } from 'next/headers';
import type { Surplus, SurplusDetails } from '@/lib/domain/surpluses/types';
import { BACKEND_SURPLUS_PATHS } from '@/lib/server/api/path';
import { fetchBackendResponse } from '@/lib/server/fetch';
import type { PaginatedResponse } from '@/lib/server/types';
import { tokenizePath } from '@/lib/utils/tokenizePath';
import {
  getPaginationSearch,
  type PaginationSearchInput,
} from '@/lib/utils/url';

const fetchSurplusResource = async <T>(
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

export const getServerSurpluses = (input?: PaginationSearchInput) =>
  fetchSurplusResource<PaginatedResponse<Surplus>>(
    BACKEND_SURPLUS_PATHS.surpluses,
    getPaginationSearch(input)
  );

export const getServerSurplus = (surplusId: string | number) =>
  fetchSurplusResource<SurplusDetails>(
    tokenizePath(BACKEND_SURPLUS_PATHS.surplus, { id: surplusId })
  );
