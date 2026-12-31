import {
  PRODUCT_STATUS,
  VARIANT_STATUS_FILTER,
} from '@/lib/domain/products/constants';
import type { ProductVariant } from '@/lib/domain/products/types';
import {
  filterProductVariants,
  getVariantStatusCounts,
} from './filterProductVariants';

const variants: ProductVariant[] = [
  {
    id: 1,
    name: 'Classic Tee Navy S',
    description: 'Navy small',
    status: PRODUCT_STATUS.ACTIVE,
    sku: 'TEE-NVY-S',
    barcode: '1000001',
    unitOfMeasurement: {
      id: 3,
      name: 'Piece',
      symbol: 'pc',
      status: 'ACTIVE',
    },
    createdAt: '2026-07-03T07:20:30.291Z',
    productVariantAttributeValues: [
      {
        id: 10,
        attribute: {
          id: 1,
          name: 'Color',
          sortOrder: 1,
          status: 'ACTIVE',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
        attributeValue: {
          id: 11,
          name: 'Midnight Navy',
          sortOrder: 1,
          status: 'ACTIVE',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      },
    ],
  },
  {
    id: 2,
    name: 'Classic Tee Olive M',
    description: '',
    status: PRODUCT_STATUS.DRAFT,
    sku: 'TEE-OLV-M',
    barcode: '1000002',
    unitOfMeasurement: {
      id: 4,
      name: 'Kilogram',
      symbol: 'kg',
      status: 'ACTIVE',
    },
    createdAt: '2026-07-03T07:20:30.291Z',
    productVariantAttributeValues: [
      {
        id: 20,
        attribute: {
          id: 1,
          name: 'Color',
          sortOrder: 1,
          status: 'ACTIVE',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
        attributeValue: {
          id: 21,
          name: 'Washed Olive',
          sortOrder: 2,
          status: 'ACTIVE',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      },
    ],
  },
];

describe('filterProductVariants', () => {
  it('filters variants by status', () => {
    expect(
      filterProductVariants({
        searchQuery: '',
        statusFilter: PRODUCT_STATUS.DRAFT,
        variants,
      }).map((variant) => variant.id)
    ).toEqual([2]);
  });

  it('matches across name, SKU, barcode, and attribute values', () => {
    expect(
      filterProductVariants({
        searchQuery: 'tee-nvy',
        statusFilter: VARIANT_STATUS_FILTER.ALL,
        variants,
      }).map((variant) => variant.id)
    ).toEqual([1]);

    expect(
      filterProductVariants({
        searchQuery: '1000002',
        statusFilter: VARIANT_STATUS_FILTER.ALL,
        variants,
      }).map((variant) => variant.id)
    ).toEqual([2]);

    expect(
      filterProductVariants({
        searchQuery: 'washed olive',
        statusFilter: VARIANT_STATUS_FILTER.ALL,
        variants,
      }).map((variant) => variant.id)
    ).toEqual([2]);

    expect(
      filterProductVariants({
        searchQuery: 'kilogram',
        statusFilter: VARIANT_STATUS_FILTER.ALL,
        variants,
      }).map((variant) => variant.id)
    ).toEqual([2]);

    expect(
      filterProductVariants({
        searchQuery: 'pc',
        statusFilter: VARIANT_STATUS_FILTER.ALL,
        variants,
      }).map((variant) => variant.id)
    ).toEqual([1]);
  });

  it('matches multi-word queries across fields and ignores attribute names', () => {
    expect(
      filterProductVariants({
        searchQuery: 'midnight   tee-nvy',
        statusFilter: VARIANT_STATUS_FILTER.ALL,
        variants,
      }).map((variant) => variant.id)
    ).toEqual([1]);

    expect(
      filterProductVariants({
        searchQuery: 'midnight 1000002',
        statusFilter: VARIANT_STATUS_FILTER.ALL,
        variants,
      }).map((variant) => variant.id)
    ).toEqual([]);

    expect(
      filterProductVariants({
        searchQuery: 'color',
        statusFilter: VARIANT_STATUS_FILTER.ALL,
        variants,
      }).map((variant) => variant.id)
    ).toEqual([]);
  });

  it('computes all, active, and draft counts', () => {
    expect(getVariantStatusCounts(variants)).toEqual({
      active: 1,
      all: 2,
      draft: 1,
    });
  });
});
