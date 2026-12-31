import {
  ATTRIBUTE_STATUS,
  ATTRIBUTE_VALUE_STATUS,
} from '@/lib/domain/attributes/constants';
import type { AttributeDropdown } from '@/lib/domain/attributes/types';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductVariant } from '@/lib/domain/products/types';
import {
  buildVariantAttributesFromVariant,
  mergeVariantAttributesWithDropdown,
} from './resolveVariantAttributes';

const colorDropdown: AttributeDropdown = {
  id: 1,
  name: 'Color',
  sortOrder: 0,
  status: ATTRIBUTE_STATUS.ACTIVE,
  createdAt: '2026-09-04T12:00:00.000Z',
  attributeValues: [
    {
      id: 11,
      name: 'Blue',
      sortOrder: 0,
      status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
      createdAt: '2026-09-04T12:00:00.000Z',
    },
    {
      id: 12,
      name: 'Red',
      sortOrder: 1,
      status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
      createdAt: '2026-09-04T12:00:00.000Z',
    },
  ],
};

const createVariant = (
  productVariantAttributeValues: ProductVariant['productVariantAttributeValues']
): ProductVariant => ({
  id: 102,
  name: 'Classic Cotton Tee',
  description: '',
  status: PRODUCT_STATUS.DRAFT,
  sku: 'TEE-01',
  barcode: '5060891240014',
  unitOfMeasurement: {
    id: 3,
    name: 'Piece',
    symbol: 'pc',
    status: 'ACTIVE',
  },
  createdAt: '2026-07-03T07:20:30.291Z',
  productVariantAttributeValues,
});

describe('buildVariantAttributesFromVariant', () => {
  it('preserves variant attribute statuses and groups multiple values under the same attribute without dropdown data', () => {
    const variant = createVariant([
      {
        id: 1,
        attribute: {
          id: 1,
          name: 'Color',
          sortOrder: 0,
          status: ATTRIBUTE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
        attributeValue: {
          id: 11,
          name: 'Blue',
          sortOrder: 0,
          status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
      },
      {
        id: 2,
        attribute: {
          id: 1,
          name: 'Color',
          sortOrder: 0,
          status: ATTRIBUTE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
        attributeValue: {
          id: 12,
          name: 'Red',
          sortOrder: 1,
          status: ATTRIBUTE_VALUE_STATUS.DRAFT,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
      },
      {
        id: 3,
        attribute: {
          id: 1,
          name: 'Color',
          sortOrder: 0,
          status: ATTRIBUTE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
        attributeValue: {
          id: 11,
          name: 'Blue',
          sortOrder: 0,
          status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
      },
    ]);

    expect(buildVariantAttributesFromVariant(variant)).toEqual([
      {
        id: 1,
        name: 'Color',
        sortOrder: 0,
        status: ATTRIBUTE_STATUS.ACTIVE,
        createdAt: '2026-09-04T12:00:00.000Z',
        attributeValues: [
          {
            id: 11,
            name: 'Blue',
            sortOrder: 0,
            status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
            createdAt: '2026-09-04T12:00:00.000Z',
          },
          {
            id: 12,
            name: 'Red',
            sortOrder: 1,
            status: ATTRIBUTE_VALUE_STATUS.DRAFT,
            createdAt: '2026-09-04T12:00:00.000Z',
          },
        ],
      },
    ]);
  });

  it('uses dropdown options when available and appends assigned values missing from the dropdown', () => {
    const variant = createVariant([
      {
        id: 1,
        attribute: {
          id: 1,
          name: 'Color',
          sortOrder: 0,
          status: ATTRIBUTE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
        attributeValue: {
          id: 13,
          name: 'Archive Green',
          sortOrder: 2,
          status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
      },
      {
        id: 2,
        attribute: {
          id: 2,
          name: 'Material',
          sortOrder: 1,
          status: ATTRIBUTE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
        attributeValue: {
          id: 21,
          name: 'Cotton',
          sortOrder: 0,
          status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
      },
    ]);

    expect(buildVariantAttributesFromVariant(variant, [colorDropdown])).toEqual(
      [
        {
          ...colorDropdown,
          attributeValues: [
            ...colorDropdown.attributeValues,
            {
              id: 13,
              name: 'Archive Green',
              sortOrder: 2,
              status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
              createdAt: '2026-09-04T12:00:00.000Z',
            },
          ],
        },
        {
          id: 2,
          name: 'Material',
          sortOrder: 1,
          status: ATTRIBUTE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
          attributeValues: [
            {
              id: 21,
              name: 'Cotton',
              sortOrder: 0,
              status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
              createdAt: '2026-09-04T12:00:00.000Z',
            },
          ],
        },
      ]
    );
  });
});

describe('mergeVariantAttributesWithDropdown', () => {
  it('returns existing attributes unchanged when dropdown data is empty or omitted', () => {
    expect(mergeVariantAttributesWithDropdown([colorDropdown])).toEqual([
      colorDropdown,
    ]);
    expect(mergeVariantAttributesWithDropdown([colorDropdown], [])).toEqual([
      colorDropdown,
    ]);
  });

  it('preserves locally active attribute and value statuses over stale draft dropdown entries and appends missing values', () => {
    const localColor: AttributeDropdown = {
      ...colorDropdown,
      status: ATTRIBUTE_STATUS.ACTIVE,
      attributeValues: [
        {
          id: 11,
          name: 'Cobalt Blue',
          sortOrder: 0,
          status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
        {
          id: 99,
          name: 'Legacy Navy',
          sortOrder: 3,
          status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
          createdAt: '2026-09-04T12:00:00.000Z',
        },
      ],
    };
    const localOnlyAttribute: AttributeDropdown = {
      id: 2,
      name: 'Material',
      sortOrder: 1,
      status: ATTRIBUTE_STATUS.ACTIVE,
      createdAt: '2026-09-04T12:00:00.000Z',
      attributeValues: [],
    };
    const staleDropdown: AttributeDropdown = {
      ...colorDropdown,
      status: ATTRIBUTE_STATUS.DRAFT,
      attributeValues: [
        {
          ...colorDropdown.attributeValues[0],
          status: ATTRIBUTE_VALUE_STATUS.DRAFT,
        },
        colorDropdown.attributeValues[1],
      ],
    };

    expect(
      mergeVariantAttributesWithDropdown(
        [localColor, localOnlyAttribute],
        [staleDropdown]
      )
    ).toEqual([
      {
        ...staleDropdown,
        status: ATTRIBUTE_STATUS.ACTIVE,
        attributeValues: [
          localColor.attributeValues[0],
          colorDropdown.attributeValues[1],
          localColor.attributeValues[1],
        ],
      },
      localOnlyAttribute,
    ]);
  });
});
