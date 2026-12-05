'use client';

import { useQuery } from '@tanstack/react-query';
import { getSurpluses } from '@/lib/client/api/surpluses';
import { surplusesListQueryOptions } from '@/lib/query/surpluses/surplusesQueryOptions';
import type { PaginationSearchInput } from '@/lib/utils/url';

export const useSurplusesQuery = (input?: PaginationSearchInput) =>
  useQuery(surplusesListQueryOptions(getSurpluses, input));
