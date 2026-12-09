'use client';

import { apiFetch } from '@ordero/api-client';
import type { Surplus } from '@/lib/domain/surpluses/types';
import type { PaginatedResponse } from '@/lib/server/types';
import {
  getPaginationSearch,
  type PaginationSearchInput,
} from '@/lib/utils/url';
import { CLIENT_BACKEND_PATHS } from '../path';

type SurplusesListResponse = PaginatedResponse<Surplus>;

export const getSurplusesPath = (input?: PaginationSearchInput) =>
  `${CLIENT_BACKEND_PATHS.surpluses}?${getPaginationSearch(input)}`;

export const getSurpluses = (input?: PaginationSearchInput) =>
  apiFetch<SurplusesListResponse>(getSurplusesPath(input), {
    method: 'GET',
  });
