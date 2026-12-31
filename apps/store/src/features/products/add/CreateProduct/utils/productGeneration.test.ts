import type { AttributeDropdown } from '@/lib/domain/attributes/types';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';
import { PRODUCT_GENERATION_MODE } from '../constants';
import {
  getAttributeValueSelections,
  getGeneratedProductName,
  getGeneratedProductsCount,
  getGeneratedProductVariants,
  getGeneratedSingleProductVariant,
  getProductVariantAttributeValues,
  getProductVariantsGeneratedArgs,
  getSelectedAttributeValueGroups,
  getSelectedAttributeValues,
} from './productGeneration';

const pieceUnit: UnitOfMeasurementSelection = {
  id: 3,
  name: 'Piece',
  symbol: 'pc',
  status: 'ACTIVE',
};

const attributes: AttributeDropdown[] = [
  {
    id: 2,
    name: 'Material',
    sortOrder: 1,
    status: 'DRAFT',
    createdAt: '2026-09-04T12:00:00.000Z',
    attributeValues: [
      {
        id: 21,
        name: 'Cotton',
        sortOrder: 0,
        status: 'DRAFT',
        createdAt: '2026-09-04T12:00:00.000Z',
      },
    ],
  },
  {
    id: 1,
    name: 'Color',
    sortOrder: 0,
    status: 'DRAFT',
    createdAt: '2026-09-04T12:00:00.000Z',
    attributeValues: [
      {
        id: 11,
        name: 'Blue',
        sortOrder: 0,
        status: 'DRAFT',
        createdAt: '2026-09-04T12:00:00.000Z',
      },
      {
        id: 12,
        name: 'Red',
        sortOrder: 1,
        status: 'DRAFT',
        createdAt: '2026-09-04T12:00:00.000Z',
      },
    ],
  },
];

describe('product generation', () => {
  it('counts the products a selection generates without building them', () => {
    expect(getGeneratedProductsCount(attributes, {})).toBe(0);
    expect(getGeneratedProductsCount(attributes, { '2': [] })).toBe(0);
    expect(getGeneratedProductsCount(attributes, { '2': ['21'] })).toBe(1);
    expect(
      getGeneratedProductsCount(attributes, { '1': ['11', '12'], '2': ['21'] })
    ).toBe(2);
    expect(getGeneratedProductsCount(attributes, { '1': ['11', '99'] })).toBe(
      1
    );
    expect(
      getGeneratedProductsCount(attributes, { '1': ['11', '12'], '2': ['21'] })
    ).toBe(
      getGeneratedProductVariants({
        attributeValuesByAttributeId: { '1': ['11', '12'], '2': ['21'] },
        attributes,
        description: '',
        productName: 'Running Shoes',
        unitOfMeasurement: pieceUnit,
      }).length
    );
  });

  it('keeps only selections that belong to the current attributes', () => {
    expect(
      getAttributeValueSelections(
        { '1': ['11', '99'], '2': ['21'], '3': ['31'] },
        [attributes[1]]
      )
    ).toEqual({ '1': ['11'] });
  });

  it('maps selected values to their display values and variant payload', () => {
    const selectedAttributeValues = getSelectedAttributeValues(attributes, {
      '1': ['11'],
      '2': ['21'],
    });

    expect(selectedAttributeValues).toEqual([
      { id: 21, name: 'Cotton' },
      { id: 11, name: 'Blue' },
    ]);
    expect(
      getSelectedAttributeValueGroups(attributes, { '1': ['11'], '2': ['21'] })
    ).toEqual([[{ id: 21, name: 'Cotton' }], [{ id: 11, name: 'Blue' }]]);
    expect(
      getGeneratedProductName(' Running Shoes ', selectedAttributeValues)
    ).toBe('Running Shoes Cotton Blue');
    expect(
      getGeneratedSingleProductVariant({
        attributeValues: selectedAttributeValues,
        description: 'Lightweight',
        productName: ' Running Shoes ',
        unitOfMeasurement: pieceUnit,
      })
    ).toEqual({
      attributeValueIds: [21, 11],
      barcode: '',
      description: 'Lightweight',
      name: 'Running Shoes Cotton Blue',
      sku: '',
      status: PRODUCT_STATUS.DRAFT,
      unitOfMeasurement: pieceUnit,
    });
    expect(getProductVariantAttributeValues(attributes, [11, 99])).toEqual([
      { id: 11, name: 'Blue' },
    ]);
    expect(
      getProductVariantAttributeValues(attributes, [12, 21, 11, 21])
    ).toEqual([
      { id: 21, name: 'Cotton' },
      { id: 11, name: 'Blue' },
      { id: 12, name: 'Red' },
    ]);
    expect(
      getProductVariantAttributeValues([...attributes].reverse(), [12, 21])
    ).toEqual([
      { id: 12, name: 'Red' },
      { id: 21, name: 'Cotton' },
    ]);
  });

  it('creates the cartesian product of selected attribute values', () => {
    expect(
      getGeneratedProductVariants({
        attributeValuesByAttributeId: { '1': ['11', '12'], '2': ['21'] },
        attributes,
        description: '',
        productName: 'Running Shoes',
        unitOfMeasurement: pieceUnit,
      })
    ).toEqual([
      {
        attributeValueIds: [21, 11],
        barcode: '',
        description: '',
        name: 'Running Shoes Cotton Blue',
        sku: '',
        status: PRODUCT_STATUS.DRAFT,
        unitOfMeasurement: pieceUnit,
      },
      {
        attributeValueIds: [21, 12],
        barcode: '',
        description: '',
        name: 'Running Shoes Cotton Red',
        sku: '',
        status: PRODUCT_STATUS.DRAFT,
        unitOfMeasurement: pieceUnit,
      },
    ]);
  });

  it('does not create multiple products when no values are selected', () => {
    expect(
      getGeneratedProductVariants({
        attributeValuesByAttributeId: {},
        attributes,
        description: '',
        productName: 'Running Shoes',
        unitOfMeasurement: pieceUnit,
      })
    ).toEqual([]);
  });

  it('builds one variant per value combination in multiple-products mode', () => {
    expect(
      getProductVariantsGeneratedArgs({
        generationMode: PRODUCT_GENERATION_MODE.many,
        value: {
          attributes,
          attributeValues: { '1': ['11', '12'], '2': ['21'] },
          category: { id: 3, name: 'Footwear', status: 'ACTIVE' },
          description: 'Lightweight',
          name: 'Running Shoes',
          unitOfMeasurement: pieceUnit,
        },
      })
    ).toEqual({
      attributes,
      category: { id: 3, name: 'Footwear', status: 'ACTIVE' },
      description: 'Lightweight',
      name: 'Running Shoes',
      productVariants: [
        {
          attributeValueIds: [21, 11],
          barcode: '',
          description: 'Lightweight',
          name: 'Running Shoes Cotton Blue',
          sku: '',
          status: PRODUCT_STATUS.DRAFT,
          unitOfMeasurement: pieceUnit,
        },
        {
          attributeValueIds: [21, 12],
          barcode: '',
          description: 'Lightweight',
          name: 'Running Shoes Cotton Red',
          sku: '',
          status: PRODUCT_STATUS.DRAFT,
          unitOfMeasurement: pieceUnit,
        },
      ],
    });
  });

  it('builds a single variant from the selected values in single-product mode', () => {
    expect(
      getProductVariantsGeneratedArgs({
        generationMode: PRODUCT_GENERATION_MODE.one,
        value: {
          attributes,
          attributeValues: { '1': ['11'], '2': ['21'] },
          category: { id: 3, name: 'Footwear', status: 'ACTIVE' },
          description: '',
          name: 'Running Shoes',
          unitOfMeasurement: pieceUnit,
        },
      }).productVariants
    ).toHaveLength(1);
    expect(
      getProductVariantsGeneratedArgs({
        generationMode: PRODUCT_GENERATION_MODE.one,
        value: {
          attributes: [],
          attributeValues: {},
          category: { id: 3, name: 'Footwear', status: 'ACTIVE' },
          description: '',
          name: 'Running Shoes',
          unitOfMeasurement: pieceUnit,
        },
      }).productVariants
    ).toEqual([
      {
        attributeValueIds: [],
        barcode: '',
        description: '',
        name: 'Running Shoes',
        sku: '',
        status: PRODUCT_STATUS.DRAFT,
        unitOfMeasurement: pieceUnit,
      },
    ]);
  });
});
