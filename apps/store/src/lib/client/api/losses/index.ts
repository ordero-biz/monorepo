'use client';

import { apiFetch } from '@ordero/api-client';
import type { Loss } from '@/lib/domain/losses/types';
import type { PaginatedResponse } from '@/lib/server/types';
import {
  getPaginationSearch,
  type PaginationSearchInput,
} from '@/lib/utils/url';
import { CLIENT_BACKEND_PATHS } from '../path';

type LossesListResponse = PaginatedResponse<Loss>;

export const getLossesPath = (input?: PaginationSearchInput) =>
  `${CLIENT_BACKEND_PATHS.losses}?${getPaginationSearch(input)}`;

export const getLosses = (input?: PaginationSearchInput) =>
  apiFetch<LossesListResponse>(getLossesPath(input), {
    method: 'GET',
  });
