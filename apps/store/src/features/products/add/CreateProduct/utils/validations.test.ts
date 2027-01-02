import type { AttributeDropdown } from '@/lib/domain/attributes/types';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import {
  validateProductCategory,
  validateProductName,
  validateProductUnitOfMeasurement,
} from '../../../shared/validations';
import {
  DEFAULT_MAX_GENERATED_PRODUCT_VARIANTS,
  PRODUCT_GENERATION_MODE,
} from '../constants';
import type {
  ProductGenerationValues,
  ProductVariantsCreationValues,
} from '../types';
import {
  canSetVariantStatus,
  validateProductAttributes,
  validateProductConfiguration,
  validateProductStatus,
  validateProductTemplate,
  validateProductVariantStatus,
  validateProductVariants,
} from './validations';

it.each([
  ['DRAFT', 'DRAFT', true],
  ['DRAFT', 'ACTIVE', false],
  ['ACTIVE', 'DRAFT', true],
  ['ACTIVE', 'ACTIVE', true],
] as const)('keeps %s product eligibility and %s variant validation aligned', (productStatus, value, allowed) => {
  expect(canSetVariantStatus(productStatus, value)).toBe(allowed);
  expect(validateProductVariantStatus({ productStatus, value })).toBe(
    allowed
      ? undefined
      : 'Variants can be active only when the product is active'
  );
});

it('ignores a cleared or unknown status from the selector', () => {
  expect(canSetVariantStatus('ACTIVE', null)).toBe(false);
  expect(canSetVariantStatus('ACTIVE', 'UNKNOWN')).toBe(false);
});

const pieceUnit = {
  id: 3,
  name: 'Piece',
  symbol: 'pc',
  status: 'ACTIVE' as const,
};

const getProductGenerationValues = (): ProductGenerationValues => ({
  attributes: [],
  attributeValues: {},
  category: { id: 2, name: 'Footwear', status: 'ACTIVE' },
  description: '',
  name: 'Running Shoes',
  unitOfMeasurement: pieceUnit,
});

const getProductVariantsCreationValues = (
  productVariants: ProductVariantsCreationValues['productVariants']
): ProductVariantsCreationValues => ({
  category: { id: 2, name: 'Footwear', status: 'ACTIVE' },
  description: '',
  name: 'Running Shoes',
  productVariants,
  status: PRODUCT_STATUS.DRAFT,
});

const colorAttribute = {
  id: 7,
  name: 'Color',
  sortOrder: 1,
  status: 'DRAFT',
  createdAt: '2026-07-14T17:54:42.035Z',
  attributeValues: [],
} satisfies AttributeDropdown;

describe('validateProductName', () => {
  it('rejects a whitespace-only product name', () => {
    expect(validateProductName({ value: '   ' })).toBe(
      'Product name is required'
    );
  });

  it('accepts a non-empty product name', () => {
    expect(validateProductName({ value: 'Running Shoes' })).toBeUndefined();
  });
});

describe('validateProductCategory', () => {
  it('rejects draft categories and accepts active categories', () => {
    expect(
      validateProductCategory({
        value: { id: 2, name: 'Tea', status: 'DRAFT' },
      })
    ).toBe('Activate this category before using it for a product');
    expect(
      validateProductCategory({
        value: { id: 2, name: 'Tea', status: 'ACTIVE' },
      })
    ).toBeUndefined();
  });
  it('requires a category', () => {
    expect(validateProductCategory({ value: null })).toBe(
      'Category is required'
    );
  });

  it('accepts a selected category', () => {
    expect(
      validateProductCategory({
        value: { id: 2, name: 'Footwear', status: 'ACTIVE' },
      })
    ).toBeUndefined();
  });
});

describe('validateProductUnitOfMeasurement', () => {
  it('requires a unit and rejects draft units', () => {
    expect(validateProductUnitOfMeasurement({ value: null })).toBe(
      'Unit of measurement is required'
    );
    expect(
      validateProductUnitOfMeasurement({
        value: { id: 3, name: 'Piece', symbol: 'pc', status: 'DRAFT' },
      })
    ).toBe('Activate this unit of measurement before using it for a product');
    expect(
      validateProductUnitOfMeasurement({ value: pieceUnit })
    ).toBeUndefined();
  });
});

describe('validateProductStatus', () => {
  it('accepts the supported product statuses', () => {
    expect(
      validateProductStatus({ value: PRODUCT_STATUS.DRAFT })
    ).toBeUndefined();
    expect(
      validateProductStatus({ value: PRODUCT_STATUS.ACTIVE })
    ).toBeUndefined();
  });

  it('rejects an unsupported product status', () => {
    expect(validateProductStatus({ value: 'ARCHIVED' as never })).toBe(
      'Product status must be Draft or Active'
    );
  });
});

describe('validateProductAttributes', () => {
  it('requires at least one attribute', () => {
    expect(validateProductAttributes({ value: [] })).toBe(
      'Select at least one attribute.'
    );
  });

  it('accepts selected attributes', () => {
    expect(
      validateProductAttributes({ value: [colorAttribute] })
    ).toBeUndefined();
  });
});

describe('validateProductTemplate', () => {
  it('leaves single-field rules to the field validators', () => {
    expect(
      validateProductTemplate({
        generationMode: PRODUCT_GENERATION_MODE.many,
        maxGeneratedProductVariants: DEFAULT_MAX_GENERATED_PRODUCT_VARIANTS,
        value: {
          ...getProductGenerationValues(),
          attributes: [],
          category: null,
          name: '   ',
        },
      })
    ).toBeUndefined();
  });

  it('requires an attribute value in multiple-products mode', () => {
    expect(
      validateProductTemplate({
        generationMode: PRODUCT_GENERATION_MODE.many,
        maxGeneratedProductVariants: DEFAULT_MAX_GENERATED_PRODUCT_VARIANTS,
        value: {
          ...getProductGenerationValues(),
          attributes: [colorAttribute],
        },
      })
    ).toEqual({
      fields: {
        attributeValues: 'Select at least one attribute value.',
      },
    });
  });

  it('rejects several values of one attribute only in single-product mode', () => {
    const value = {
      ...getProductGenerationValues(),
      attributes: [
        {
          ...colorAttribute,
          attributeValues: [11, 12].map((id) => ({
            id,
            name: `Value ${id}`,
            sortOrder: 0,
            status: 'ACTIVE' as const,
            createdAt: '2026-07-14T17:54:42.035Z',
          })),
        },
      ],
      attributeValues: { '7': ['11', '12'] },
    };
    const args = {
      maxGeneratedProductVariants: DEFAULT_MAX_GENERATED_PRODUCT_VARIANTS,
      value,
    };

    expect(
      validateProductTemplate({
        ...args,
        generationMode: PRODUCT_GENERATION_MODE.one,
      })
    ).toEqual({
      fields: {
        attributeValues:
          'A single variant can have only one value per attribute. Remove the extra values or choose Multiple variants.',
      },
    });
    expect(
      validateProductTemplate({
        ...args,
        generationMode: PRODUCT_GENERATION_MODE.many,
      })
    ).toBeUndefined();
    expect(
      validateProductTemplate({
        ...args,
        generationMode: PRODUCT_GENERATION_MODE.one,
        value: { ...value, attributeValues: { '7': ['11'] } },
      })
    ).toBeUndefined();
  });
});

describe('validateProductTemplate generation limit', () => {
  const createAttribute = (id: number, valueCount: number) => ({
    ...colorAttribute,
    attributeValues: Array.from({ length: valueCount }, (_, index) => ({
      createdAt: colorAttribute.createdAt,
      id: id * 1000 + index,
      name: `Value ${index}`,
      sortOrder: index,
      status: 'DRAFT' as const,
    })),
    id,
  });

  it('rejects selections that generate too many products', () => {
    const attributes = [createAttribute(1, 23), createAttribute(2, 23)];

    expect(
      validateProductTemplate({
        generationMode: PRODUCT_GENERATION_MODE.many,
        maxGeneratedProductVariants: DEFAULT_MAX_GENERATED_PRODUCT_VARIANTS,
        value: {
          ...getProductGenerationValues(),
          attributes,
          attributeValues: {
            '1': attributes[0].attributeValues.map(({ id }) => String(id)),
            '2': attributes[1].attributeValues.map(({ id }) => String(id)),
          },
        },
      })
    ).toEqual({
      fields: {
        attributeValues: `Selected values generate 529 products. Select fewer values to generate at most ${DEFAULT_MAX_GENERATED_PRODUCT_VARIANTS}.`,
      },
    });
  });

  it('uses the provided limit instead of the default', () => {
    const attributes = [createAttribute(1, 4), createAttribute(2, 3)];
    const value = {
      ...getProductGenerationValues(),
      attributes,
      attributeValues: {
        '1': attributes[0].attributeValues.map(({ id }) => String(id)),
        '2': attributes[1].attributeValues.map(({ id }) => String(id)),
      },
    };

    expect(
      validateProductTemplate({
        generationMode: PRODUCT_GENERATION_MODE.many,
        maxGeneratedProductVariants: 10,
        value,
      })
    ).toEqual({
      fields: {
        attributeValues:
          'Selected values generate 12 products. Select fewer values to generate at most 10.',
      },
    });
    expect(
      validateProductTemplate({
        generationMode: PRODUCT_GENERATION_MODE.many,
        maxGeneratedProductVariants: 12,
        value,
      })
    ).toBeUndefined();
  });

  it('allows selections up to the limit', () => {
    const attributes = [createAttribute(1, 22), createAttribute(2, 22)];

    expect(
      validateProductTemplate({
        generationMode: PRODUCT_GENERATION_MODE.many,
        maxGeneratedProductVariants: DEFAULT_MAX_GENERATED_PRODUCT_VARIANTS,
        value: {
          ...getProductGenerationValues(),
          attributes,
          attributeValues: {
            '1': attributes[0].attributeValues.map(({ id }) => String(id)),
            '2': attributes[1].attributeValues.map(({ id }) => String(id)),
          },
        },
      })
    ).toBeUndefined();
  });
});

describe('validateProductVariants', () => {
  it('requires attribute values, a name, barcode, SKU, and unit for each variant', () => {
    expect(
      validateProductVariants({
        requireAttributeValueIds: true,
        value: getProductVariantsCreationValues([
          {
            attributeValueIds: [],
            barcode: '   ',
            description: '',
            name: '',
            sku: '',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: null,
          },
        ]),
      })
    ).toEqual({
      fields: {
        'productVariants[0].attributeValueIds':
          'Select at least one attribute value',
        'productVariants[0].barcode': 'Barcode is required',
        'productVariants[0].name': 'Product variant name is required',
        'productVariants[0].sku': 'SKU is required',
        'productVariants[0].unitOfMeasurement':
          'Unit of measurement is required',
      },
    });
  });

  it('allows a single generated product variant without attribute values', () => {
    expect(
      validateProductVariants({
        requireAttributeValueIds: false,
        value: getProductVariantsCreationValues([
          {
            attributeValueIds: [],
            barcode: 'barcode-1',
            description: '',
            name: 'Running Shoes',
            sku: 'SHOE',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: pieceUnit,
          },
        ]),
      })
    ).toBeUndefined();
  });

  it('keeps repeated missing identifiers separate and recomputes them on resubmission', () => {
    const value = getProductVariantsCreationValues(
      [1, 2].map((id) => ({
        sku: '',
        barcode: '',
        name: 'Shirt',
        description: '',
        status: PRODUCT_STATUS.DRAFT,
        attributeValueIds: [id],
        unitOfMeasurement: pieceUnit,
      }))
    );
    const validate = () =>
      validateProductVariants({ value, requireAttributeValueIds: true })
        ?.fields;
    expect(validate()).toEqual({
      'productVariants[0].sku': 'SKU is required',
      'productVariants[0].barcode': 'Barcode is required',
      'productVariants[1].sku': 'SKU is required',
      'productVariants[1].barcode': 'Barcode is required',
    });
    value.productVariants[0].sku = 'A';
    value.productVariants[1].barcode = '123';
    expect(validate()).toEqual({
      'productVariants[0].barcode': 'Barcode is required',
      'productVariants[1].sku': 'SKU is required',
    });
  });

  it('requires unique barcodes and SKUs across variants', () => {
    expect(
      validateProductVariants({
        requireAttributeValueIds: true,
        value: getProductVariantsCreationValues([
          {
            attributeValueIds: [72],
            barcode: 'barcode-1',
            description: '',
            name: 'Running Shoes Blue',
            sku: 'SHOE-BLUE',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: pieceUnit,
          },
          {
            attributeValueIds: [71],
            barcode: ' barcode-1 ',
            description: '',
            name: 'Running Shoes Red',
            sku: 'SHOE-BLUE',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: pieceUnit,
          },
        ]),
      })
    ).toEqual({
      fields: {
        'productVariants[0].barcode': 'Barcode must be unique across variants',
        'productVariants[0].sku': 'SKU must be unique across variants',
        'productVariants[1].barcode': 'Barcode must be unique across variants',
        'productVariants[1].sku': 'SKU must be unique across variants',
      },
    });
  });

  it('marks every variant that shares a barcode or SKU', () => {
    expect(
      validateProductVariants({
        requireAttributeValueIds: true,
        value: getProductVariantsCreationValues([
          {
            attributeValueIds: [70],
            barcode: 'barcode-1',
            description: '',
            name: 'Running Shoes Red',
            sku: 'SHOE',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: pieceUnit,
          },
          {
            attributeValueIds: [71],
            barcode: 'barcode-1',
            description: '',
            name: 'Running Shoes Green',
            sku: 'SHOE',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: pieceUnit,
          },
          {
            attributeValueIds: [72],
            barcode: 'barcode-1',
            description: '',
            name: 'Running Shoes Blue',
            sku: 'SHOE',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: pieceUnit,
          },
        ]),
      })
    ).toEqual({
      fields: {
        'productVariants[0].barcode': 'Barcode must be unique across variants',
        'productVariants[0].sku': 'SKU must be unique across variants',
        'productVariants[1].barcode': 'Barcode must be unique across variants',
        'productVariants[1].sku': 'SKU must be unique across variants',
        'productVariants[2].barcode': 'Barcode must be unique across variants',
        'productVariants[2].sku': 'SKU must be unique across variants',
      },
    });
  });

  it('requires unique attribute value sets across variants', () => {
    expect(
      validateProductVariants({
        requireAttributeValueIds: true,
        value: getProductVariantsCreationValues([
          {
            attributeValueIds: [72, 80],
            barcode: 'barcode-1',
            description: '',
            name: 'Running Shoes Blue China',
            sku: 'SHOE-BLUE-CHINA',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: pieceUnit,
          },
          {
            attributeValueIds: [80, 72],
            barcode: 'barcode-2',
            description: '',
            name: 'Running Shoes China Blue',
            sku: 'SHOE-CHINA-BLUE',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: pieceUnit,
          },
        ]),
      })
    ).toEqual({
      fields: {
        'productVariants[0].attributeValueIds':
          'Attribute values must be unique across variants',
        'productVariants[1].attributeValueIds':
          'Attribute values must be unique across variants',
      },
    });
  });

  it('accepts variants with unique attribute values, barcodes, and SKUs', () => {
    expect(
      validateProductVariants({
        requireAttributeValueIds: true,
        value: getProductVariantsCreationValues([
          {
            attributeValueIds: [72],
            barcode: 'barcode-1',
            description: '',
            name: 'Running Shoes Blue',
            sku: 'SHOE-BLUE',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: pieceUnit,
          },
          {
            attributeValueIds: [71],
            barcode: 'barcode-2',
            description: '',
            name: 'Running Shoes Red',
            sku: 'SHOE-RED',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: pieceUnit,
          },
        ]),
      })
    ).toBeUndefined();
  });
});

describe('validateProductConfiguration', () => {
  it.each([
    'one',
    'many',
  ] as const)('rejects active variants of a draft product in %s mode, including later rows', (generationMode) => {
    const variants = Array.from({ length: 25 }, (_, index) => ({
      attributeValueIds: [index + 1],
      barcode: `barcode-${index}`,
      description: '',
      name: `Variant ${index}`,
      sku: `sku-${index}`,
      status: index === 24 ? PRODUCT_STATUS.ACTIVE : PRODUCT_STATUS.DRAFT,
      unitOfMeasurement: pieceUnit,
    }));
    expect(
      validateProductConfiguration({
        generationMode,
        value: getProductVariantsCreationValues(variants),
      })
    ).toEqual({
      fields: {
        'productVariants[24].status':
          'Variants can be active only when the product is active',
      },
    });
  });

  it.each([
    [PRODUCT_STATUS.DRAFT, PRODUCT_STATUS.DRAFT],
    [PRODUCT_STATUS.ACTIVE, PRODUCT_STATUS.DRAFT],
    [PRODUCT_STATUS.ACTIVE, PRODUCT_STATUS.ACTIVE],
  ])('allows an active product with variant statuses %s and %s', (first, second) => {
    const variants = [first, second].map((status, index) => ({
      attributeValueIds: [index + 1],
      barcode: `barcode-${index}`,
      description: '',
      name: `Variant ${index}`,
      sku: `sku-${index}`,
      status,
      unitOfMeasurement: pieceUnit,
    }));
    expect(
      validateProductConfiguration({
        generationMode: PRODUCT_GENERATION_MODE.many,
        value: {
          ...getProductVariantsCreationValues(variants),
          status: PRODUCT_STATUS.ACTIVE,
        },
      })
    ).toBeUndefined();
  });

  it('validates common product details without mounted fields', () => {
    expect(
      validateProductConfiguration({
        generationMode: PRODUCT_GENERATION_MODE.one,
        value: {
          ...getProductVariantsCreationValues([
            {
              attributeValueIds: [],
              barcode: 'barcode-1',
              description: '',
              name: 'Running Shoes',
              sku: 'SHOE',
              status: 'ARCHIVED' as never,
              unitOfMeasurement: pieceUnit,
            },
          ]),
          category: null,
          name: '   ',
          status: 'ARCHIVED' as never,
        },
      })
    ).toEqual({
      fields: {
        name: 'Product name is required',
        category: 'Category is required',
        status: 'Product status must be Draft or Active',
        'productVariants[0].status': 'Product status must be Draft or Active',
      },
    });
  });

  it('applies multiple-product variant requirements without generation fields', () => {
    expect(
      validateProductConfiguration({
        generationMode: PRODUCT_GENERATION_MODE.many,
        value: getProductVariantsCreationValues([
          {
            attributeValueIds: [],
            barcode: 'barcode-1',
            description: '',
            name: 'Running Shoes',
            sku: 'SHOE',
            status: PRODUCT_STATUS.DRAFT,
            unitOfMeasurement: pieceUnit,
          },
        ]),
      })
    ).toEqual({
      fields: {
        'productVariants[0].attributeValueIds':
          'Select at least one attribute value',
      },
    });
  });
});
