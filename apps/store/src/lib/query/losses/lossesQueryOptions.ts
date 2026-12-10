import type { ApiResult } from '@ordero/api-types';
import { queryOptions } from '@tanstack/react-query';
import type { Loss } from '@/lib/domain/losses/types';
import type { PaginatedResponse } from '@/lib/server/types';
import type { PaginationSearchInput } from '@/lib/utils/url';
import { lossesQueryKeys } from './lossesQueryKeys';

type LossesFetcher = (
  input?: PaginationSearchInput
) => Promise<ApiResult<PaginatedResponse<Loss>>>;

const unwrapApiResult = async <T>(request: Promise<ApiResult<T>>) => {
  const result = await request;

  if (!result.ok) {
    throw result.error;
  }

  return result.data;
};

export const lossesListQueryOptions = (
  fetchLosses: LossesFetcher,
  input?: PaginationSearchInput
) =>
  queryOptions({
    queryKey: lossesQueryKeys.listPage(input),
    queryFn: () => unwrapApiResult(fetchLosses(input)),
  });
