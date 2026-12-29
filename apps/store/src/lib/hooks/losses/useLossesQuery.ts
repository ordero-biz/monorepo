'use client';

import { useQuery } from '@tanstack/react-query';
import { getLosses } from '@/lib/client/api/losses';
import { lossesListQueryOptions } from '@/lib/query/losses/lossesQueryOptions';
import type { PaginationSearchInput } from '@/lib/utils/url';

export const useLossesQuery = (input?: PaginationSearchInput) =>
  useQuery(lossesListQueryOptions(getLosses, input));
