'use client';

import { apiFetch } from '@ordero/api-client';
import type { Loss, LossDetails, LossStatus } from '@/lib/domain/losses/types';
import type { PaginatedResponse } from '@/lib/server/types';
import {
  getPaginationSearch,
  type PaginationSearchInput,
} from '@/lib/utils/url';
import { CLIENT_BACKEND_PATHS } from '../path';

type LossesListResponse = PaginatedResponse<Loss>;

export type LossEntryData = {
  productVariantId: number;
  unitOfMeasurementId: number;
  quantity: number;
  comment?: string | null;
};

export type CreateLossData = {
  warehouseId: number;
  lossNumber: string;
  status: LossStatus;
  comment?: string | null;
  lossEntries?: LossEntryData[];
};

export const getLossesPath = (input?: PaginationSearchInput) =>
  `${CLIENT_BACKEND_PATHS.losses}?${getPaginationSearch(input)}`;

export const getLosses = (input?: PaginationSearchInput) =>
  apiFetch<LossesListResponse>(getLossesPath(input), {
    method: 'GET',
  });

export const createLoss = (input: CreateLossData) =>
  apiFetch<LossDetails>(CLIENT_BACKEND_PATHS.losses, {
    method: 'POST',
    body: input,
  });
