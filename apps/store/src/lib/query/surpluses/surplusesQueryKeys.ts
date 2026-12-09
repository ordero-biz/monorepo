import type { PaginationSearchInput } from '@/lib/utils/url';

export const surplusesQueryKeys = {
  list: ['surpluses', 'list'] as const,
  listPage: (input?: PaginationSearchInput) =>
    [...surplusesQueryKeys.list, input ?? {}] as const,
  detail: (surplusId: string | number) =>
    ['surpluses', 'detail', String(surplusId)] as const,
};
