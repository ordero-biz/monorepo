'use client';

import { apiFetch } from '@ordero/api-client';
import type {
  Surplus,
  SurplusDetails,
  SurplusStatus,
} from '@/lib/domain/surpluses/types';
import type { PaginatedResponse } from '@/lib/server/types';
import { tokenizePath } from '@/lib/utils/tokenizePath';
import {
  getPaginationSearch,
  type PaginationSearchInput,
} from '@/lib/utils/url';
import { CLIENT_BACKEND_PATHS } from '../path';

type SurplusesListResponse = PaginatedResponse<Surplus>;

export type SurplusEntryData = {
  productVariantId: number;
  unitOfMeasurementId: number;
  quantity: number;
  unitCost: number;
  comment?: string | null;
};

export type CreateSurplusData = {
  warehouseId: number;
  surplusNumber: string;
  status: SurplusStatus;
  comment?: string | null;
  surplusEntries?: SurplusEntryData[];
};

export type UpdateSurplusFieldData = Partial<CreateSurplusData>;

export type UpdateSurplusData = UpdateSurplusFieldData & {
  surplusId: string | number;
  expectedVersion: number;
};

export const getSurplusesPath = (input?: PaginationSearchInput) =>
  `${CLIENT_BACKEND_PATHS.surpluses}?${getPaginationSearch(input)}`;

export const getSurpluses = (input?: PaginationSearchInput) =>
  apiFetch<SurplusesListResponse>(getSurplusesPath(input), {
    method: 'GET',
  });

export const getSurplus = (surplusId: string | number) =>
  apiFetch<SurplusDetails>(
    tokenizePath(CLIENT_BACKEND_PATHS.surplus, { id: surplusId }),
    { method: 'GET' }
  );

export const createSurplus = (input: CreateSurplusData) =>
  apiFetch<SurplusDetails>(CLIENT_BACKEND_PATHS.surpluses, {
    method: 'POST',
    body: input,
  });

export const updateSurplus = ({ surplusId, ...input }: UpdateSurplusData) =>
  apiFetch<SurplusDetails>(
    tokenizePath(CLIENT_BACKEND_PATHS.surplus, { id: surplusId }),
    {
      method: 'PATCH',
      body: input,
    }
  );

export const deleteSurplus = (surplusId: string | number) =>
  apiFetch<void>(
    tokenizePath(CLIENT_BACKEND_PATHS.surplus, { id: surplusId }),
    { method: 'DELETE' }
  );
