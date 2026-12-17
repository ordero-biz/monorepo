'use client';

import { apiFetch } from '@ordero/api-client';
import type {
  ProductGroup,
  ProductGroupDetails,
  ProductStatus,
  ProductVariant,
} from '@/lib/domain/products/types';
import type { PaginatedResponse } from '@/lib/server/types';
import { tokenizePath } from '@/lib/utils/tokenizePath';
import {
  getPaginationSearch,
  type PaginationSearchInput,
} from '@/lib/utils/url';
import { CLIENT_BACKEND_PATHS } from '../path';

type ProductGroupsListResponse = PaginatedResponse<ProductGroup>;
type ProductVariantsListResponse = PaginatedResponse<ProductVariant>;

export type UpdateProductGroupFieldData = {
  categoryId?: number;
  description?: string | null;
  name?: string;
  status?: ProductStatus;
};

export type UpdateProductGroupData = UpdateProductGroupFieldData & {
  productGroupId: string | number;
};

export type UpdateProductVariantFieldData = {
  attributeValueIds?: number[];
  barcode?: string;
  description?: string | null;
  name?: string;
  sku?: string;
  status?: ProductStatus;
};

export type UpdateProductVariantData = UpdateProductVariantFieldData & {
  productVariantId: string | number;
};

export type CreateProductVariantItemInput = {
  attributeValueIds?: number[];
  barcode: string;
  description?: string;
  name: string;
  sku: string;
  status: ProductStatus;
};

export type CreateProductVariantsData = {
  productGroupId: string | number;
  variants: CreateProductVariantItemInput[];
};

export type CreateProductVariantResponse = {
  barcode: string;
  id: number;
  productVariantAttributeValues: { id: number }[];
  sku: string;
};

type CreateProductGroupInput = {
  categoryId: number;
  description?: string;
  name: string;
  status: ProductStatus;
  productVariants: {
    attributeValueIds: number[];
    barcode: string;
    description?: string;
    name: string;
    sku: string;
    status: ProductStatus;
  }[];
};

export const getProductGroupsPath = (input?: PaginationSearchInput) =>
  `${CLIENT_BACKEND_PATHS.productGroups}?${getPaginationSearch(input)}`;

export const getProductVariantsPath = (input?: PaginationSearchInput) =>
  `${CLIENT_BACKEND_PATHS.productVariants}?${getPaginationSearch(input)}`;

export const getProductGroups = (input?: PaginationSearchInput) =>
  apiFetch<ProductGroupsListResponse>(getProductGroupsPath(input), {
    method: 'GET',
  });

export const getProductVariants = (input?: PaginationSearchInput) =>
  apiFetch<ProductVariantsListResponse>(getProductVariantsPath(input), {
    method: 'GET',
  });

export const getProductGroup = (productGroupId: string | number) =>
  apiFetch<ProductGroupDetails>(
    tokenizePath(CLIENT_BACKEND_PATHS.productGroup, { id: productGroupId }),
    {
      method: 'GET',
    }
  );

export const createProductGroup = (input: CreateProductGroupInput) =>
  apiFetch<ProductGroup>(CLIENT_BACKEND_PATHS.productGroups, {
    method: 'POST',
    body: input,
  });

export const updateProductGroup = ({
  productGroupId,
  ...input
}: UpdateProductGroupData) =>
  apiFetch<ProductGroupDetails>(
    tokenizePath(CLIENT_BACKEND_PATHS.productGroup, { id: productGroupId }),
    {
      method: 'PATCH',
      body: input,
    }
  );

export const deleteProductGroup = (productGroupId: string | number) =>
  apiFetch<void>(
    tokenizePath(CLIENT_BACKEND_PATHS.productGroup, { id: productGroupId }),
    {
      method: 'DELETE',
    }
  );

export const updateProductVariant = ({
  productVariantId,
  ...input
}: UpdateProductVariantData) =>
  apiFetch<ProductVariant>(
    tokenizePath(CLIENT_BACKEND_PATHS.productVariant, { id: productVariantId }),
    {
      method: 'PATCH',
      body: input,
    }
  );

export const createProductVariants = ({
  productGroupId,
  variants,
}: CreateProductVariantsData) =>
  apiFetch<CreateProductVariantResponse[]>(
    tokenizePath(CLIENT_BACKEND_PATHS.productGroupVariants, {
      id: productGroupId,
    }),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(variants),
    }
  );

export const deleteProductVariant = (productVariantId: string | number) =>
  apiFetch<void>(
    tokenizePath(CLIENT_BACKEND_PATHS.productVariant, { id: productVariantId }),
    {
      method: 'DELETE',
    }
  );
