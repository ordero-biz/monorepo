import type { PaginationSearchInput } from '@/lib/utils/url';

export const lossesQueryKeys = {
  list: ['losses', 'list'] as const,
  listPage: (input?: PaginationSearchInput) =>
    [...lossesQueryKeys.list, input ?? {}] as const,
  detail: (lossId: string | number) =>
    ['losses', 'detail', String(lossId)] as const,
};
