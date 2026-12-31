import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductVariant } from '@/lib/domain/products/types';
import { getProductVariantDefaultValues } from './fields';
import { getProductVariantUpdateChanges } from './getUpdateChanges';

const baseVariant: ProductVariant = {
  id: 102,
  name: 'Classic Tee Olive M',
  description: 'Soft washed cotton',
  status: PRODUCT_STATUS.DRAFT,
  sku: 'TEE-OLV-M',
  barcode: '5060891240014',
  unitOfMeasurement: {
    id: 3,
    name: 'Piece',
    symbol: 'pc',
    status: 'ACTIVE',
  },
  createdAt: '2026-07-03T07:20:30.291Z',
  productVariantAttributeValues: [
    {
      id: 1,
      attribute: {
        id: 10,
        name: 'Color',
        sortOrder: 1,
        status: 'ACTIVE',
        createdAt: '2026-07-01T07:20:30.291Z',
      },
      attributeValue: {
        id: 21,
        name: 'Olive',
        sortOrder: 1,
        status: 'ACTIVE',
        createdAt: '2026-07-01T07:20:30.291Z',
      },
    },
    {
      id: 2,
      attribute: {
        id: 11,
        name: 'Size',
        sortOrder: 2,
        status: 'ACTIVE',
        createdAt: '2026-07-01T07:20:30.291Z',
      },
      attributeValue: {
        id: 12,
        name: 'M',
        sortOrder: 2,
        status: 'ACTIVE',
        createdAt: '2026-07-01T07:20:30.291Z',
      },
    },
  ],
};

describe('getProductVariantUpdateChanges', () => {
  it('returns undefined when normalized values are unchanged including attribute order', () => {
    const defaults = getProductVariantDefaultValues(baseVariant);

    expect(
      getProductVariantUpdateChanges({
        formValue: {
          ...defaults,
          attributeValueIds: [12, 21],
          name: `  ${defaults.name}  `,
          sku: ` ${defaults.sku} `,
        },
        variant: baseVariant,
      })
    ).toBeUndefined();
  });

  it('returns only changed fields and sends null when clearing description', () => {
    const defaults = getProductVariantDefaultValues(baseVariant);

    expect(
      getProductVariantUpdateChanges({
        formValue: {
          ...defaults,
          description: '   ',
          sku: 'TEE-OLV-M-2',
        },
        variant: baseVariant,
      })
    ).toEqual({
      description: null,
      sku: 'TEE-OLV-M-2',
    });
  });

  it('returns sorted deduplicated attributeValueIds when attributes change', () => {
    const defaults = getProductVariantDefaultValues(baseVariant);

    expect(
      getProductVariantUpdateChanges({
        formValue: {
          ...defaults,
          attributeValueIds: [30, 12, 30],
        },
        variant: baseVariant,
      })
    ).toEqual({
      attributeValueIds: [12, 30],
    });
  });

  it('ignores label-only unit changes and reports unitOfMeasurementId changes', () => {
    const defaults = getProductVariantDefaultValues(baseVariant);

    expect(
      getProductVariantUpdateChanges({
        formValue: {
          ...defaults,
          unitOfMeasurement: {
            id: 3,
            name: 'Piece Renamed',
            symbol: 'pcs',
            status: 'ACTIVE',
          },
        },
        variant: baseVariant,
      })
    ).toBeUndefined();

    expect(
      getProductVariantUpdateChanges({
        formValue: {
          ...defaults,
          unitOfMeasurement: {
            id: 4,
            name: 'Kilogram',
            symbol: 'kg',
            status: 'ACTIVE',
          },
        },
        variant: baseVariant,
      })
    ).toEqual({
      unitOfMeasurementId: 4,
    });
  });
});
