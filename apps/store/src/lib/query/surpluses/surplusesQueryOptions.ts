import type { ApiResult } from '@ordero/api-types';
import { queryOptions } from '@tanstack/react-query';
import type { Surplus, SurplusDetails } from '@/lib/domain/surpluses/types';
import type { PaginatedResponse } from '@/lib/server/types';
import type { PaginationSearchInput } from '@/lib/utils/url';
import { surplusesQueryKeys } from './surplusesQueryKeys';

type SurplusesFetcher = (
  input?: PaginationSearchInput
) => Promise<ApiResult<PaginatedResponse<Surplus>>>;

type SurplusFetcher = (
  surplusId: string | number
) => Promise<ApiResult<SurplusDetails>>;

const unwrapApiResult = async <T>(request: Promise<ApiResult<T>>) => {
  const result = await request;

  if (!result.ok) {
    throw result.error;
  }

  return result.data;
};

export const surplusesListQueryOptions = (
  fetchSurpluses: SurplusesFetcher,
  input?: PaginationSearchInput
) =>
  queryOptions({
    queryKey: surplusesQueryKeys.listPage(input),
    queryFn: () => unwrapApiResult(fetchSurpluses(input)),
  });

export const surplusQueryOptions = (
  surplusId: string | number,
  fetchSurplus: SurplusFetcher
) =>
  queryOptions({
    queryKey: surplusesQueryKeys.detail(surplusId),
    queryFn: () => unwrapApiResult(fetchSurplus(surplusId)),
    refetchOnWindowFocus: 'always',
  });
