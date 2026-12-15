'use client';

import { apiFetch } from '@ordero/api-client';
import type { Loss, LossDetails, LossStatus } from '@/lib/domain/losses/types';
import type { PaginatedResponse } from '@/lib/server/types';
import { tokenizePath } from '@/lib/utils/tokenizePath';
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

export type UpdateLossFieldData = Partial<CreateLossData>;

export type UpdateLossData = UpdateLossFieldData & {
  lossId: string | number;
  expectedVersion: number;
};

export const getLossesPath = (input?: PaginationSearchInput) =>
  `${CLIENT_BACKEND_PATHS.losses}?${getPaginationSearch(input)}`;

export const getLosses = (input?: PaginationSearchInput) =>
  apiFetch<LossesListResponse>(getLossesPath(input), {
    method: 'GET',
  });

export const getLoss = (lossId: string | number) =>
  apiFetch<LossDetails>(
    tokenizePath(CLIENT_BACKEND_PATHS.loss, { id: lossId }),
    { method: 'GET' }
  );

export const createLoss = (input: CreateLossData) =>
  apiFetch<LossDetails>(CLIENT_BACKEND_PATHS.losses, {
    method: 'POST',
    body: input,
  });

export const updateLoss = ({ lossId, ...input }: UpdateLossData) =>
  apiFetch<LossDetails>(
    tokenizePath(CLIENT_BACKEND_PATHS.loss, { id: lossId }),
    {
      method: 'PATCH',
      body: input,
    }
  );

export const deleteLoss = (lossId: string | number) =>
  apiFetch<void>(tokenizePath(CLIENT_BACKEND_PATHS.loss, { id: lossId }), {
    method: 'DELETE',
  });
