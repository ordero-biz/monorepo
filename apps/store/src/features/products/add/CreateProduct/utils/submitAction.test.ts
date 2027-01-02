import { createProductGroup } from '@/lib/client/api/products';
import { submitCreateProduct } from './submitAction';

vi.mock('@/lib/client/api/products', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/products')>(
    '@/lib/client/api/products'
  )),
  createProductGroup: vi.fn(),
}));

const pieceUnit = {
  id: 3,
  name: 'Piece',
  symbol: 'pc',
  status: 'ACTIVE' as const,
};

const createProductGroupMock = vi.mocked(createProductGroup);

describe('submitCreateProduct', () => {
  beforeEach(() => {
    createProductGroupMock.mockReset();
  });

  it('creates a product with the submitted values', async () => {
    createProductGroupMock.mockResolvedValue({
      ok: true,
      data: {
        id: 3,
        name: 'Running Shoes',
        description: 'Lightweight daily trainer',
        status: 'ACTIVE',
        createdAt: '2026-07-03T07:20:30.291Z',
        category: {
          id: 2,
          name: 'Footwear',
          status: 'ACTIVE',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      },
    });

    await expect(
      submitCreateProduct({
        name: ' Running Shoes ',
        description: 'Lightweight daily trainer',
        category: { id: 2, name: 'Footwear', status: 'ACTIVE' },
        status: 'ACTIVE',
        productVariants: [
          {
            attributeValueIds: [71],
            barcode: ' barcode-1 ',
            description: 'Blue variant',
            name: ' Running Shoes Blue ',
            sku: ' SHOE-BLUE ',
            status: 'DRAFT',
            unitOfMeasurement: pieceUnit,
          },
        ],
      })
    ).resolves.toEqual({
      ok: true,
      data: {
        id: 3,
        name: 'Running Shoes',
        description: 'Lightweight daily trainer',
        status: 'ACTIVE',
        createdAt: '2026-07-03T07:20:30.291Z',
        category: {
          id: 2,
          name: 'Footwear',
          status: 'ACTIVE',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      },
    });

    expect(createProductGroupMock).toHaveBeenCalledWith({
      categoryId: 2,
      description: 'Lightweight daily trainer',
      name: 'Running Shoes',
      status: 'ACTIVE',
      productVariants: [
        {
          attributeValueIds: [71],
          barcode: 'barcode-1',
          description: 'Blue variant',
          name: 'Running Shoes Blue',
          sku: 'SHOE-BLUE',
          status: 'DRAFT',
          unitOfMeasurementId: pieceUnit.id,
        },
      ],
    });
  });

  it('maps VALIDATION_ERROR field codes for product and variants without a redundant formError', async () => {
    createProductGroupMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          name: { code: 'PRODUCT_NAME_MUST_NOT_BE_BLANK' },
          'productVariants[0].name': {
            code: 'PRODUCT_VARIANT_NAME_MUST_NOT_BE_BLANK',
          },
          'productVariants[0].sku': {
            code: 'PRODUCT_VARIANT_SKU_MUST_NOT_BE_BLANK',
          },
          'productVariants[0].barcode': {
            code: 'PRODUCT_VARIANT_BARCODE_MUST_NOT_BE_BLANK',
          },
          'productVariants[0].unitOfMeasurementId': {
            code: 'PRODUCT_VARIANT_UNIT_OF_MEASUREMENT_ID_CANNOT_BE_NULL',
          },
        },
      },
    });

    await expect(
      submitCreateProduct({
        name: '',
        description: '',
        category: { id: 2, name: 'Footwear', status: 'ACTIVE' },
        status: 'DRAFT',
        productVariants: [],
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'Product name is required',
          'productVariants[0].name': 'Product variant name is required',
          'productVariants[0].sku': 'SKU is required',
          'productVariants[0].barcode': 'Barcode is required',
          'productVariants[0].unitOfMeasurementId':
            'Unit of measurement is required',
        },
      },
    });
  });

  it('maps PRODUCT_NAME_ALREADY_EXISTS to name and SKU/barcode conflicts to matching variant rows', async () => {
    createProductGroupMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message: 'Product with this name already exists.',
        code: 'PRODUCT_NAME_ALREADY_EXISTS',
        details: { name: 'Running Shoes' },
      },
    });

    await expect(
      submitCreateProduct({
        name: 'Running Shoes',
        description: '',
        category: { id: 2, name: 'Footwear', status: 'ACTIVE' },
        status: 'DRAFT',
        productVariants: [],
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'A product with this name already exists',
        },
      },
    });

    createProductGroupMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message: 'Product variant with this SKU already exists.',
        code: 'PRODUCT_VARIANT_SKU_ALREADY_EXISTS',
        details: { SKU: 'SHOE-1' },
      },
    });

    await expect(
      submitCreateProduct({
        name: 'Running Shoes',
        description: '',
        category: { id: 2, name: 'Footwear', status: 'ACTIVE' },
        status: 'DRAFT',
        productVariants: [
          {
            attributeValueIds: [],
            barcode: '111',
            description: '',
            name: 'V1',
            sku: ' SHOE-1 ',
            status: 'DRAFT',
            unitOfMeasurement: pieceUnit,
          },
          {
            attributeValueIds: [],
            barcode: '222',
            description: '',
            name: 'V2',
            sku: 'SHOE-1',
            status: 'DRAFT',
            unitOfMeasurement: pieceUnit,
          },
        ],
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          'productVariants[0].sku':
            'A product variant with this SKU already exists',
          'productVariants[1].sku':
            'A product variant with this SKU already exists',
        },
      },
    });

    createProductGroupMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message: 'Product variant with this barcode already exists.',
        code: 'PRODUCT_VARIANT_BARCODE_ALREADY_EXISTS',
        details: { barcode: '222' },
      },
    });

    await expect(
      submitCreateProduct({
        name: 'Running Shoes',
        description: '',
        category: { id: 2, name: 'Footwear', status: 'ACTIVE' },
        status: 'DRAFT',
        productVariants: [
          {
            attributeValueIds: [],
            barcode: '111',
            description: '',
            name: 'V1',
            sku: 'SHOE-1',
            status: 'DRAFT',
            unitOfMeasurement: pieceUnit,
          },
          {
            attributeValueIds: [],
            barcode: ' 222 ',
            description: '',
            name: 'V2',
            sku: 'SHOE-2',
            status: 'DRAFT',
            unitOfMeasurement: pieceUnit,
          },
        ],
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          'productVariants[1].barcode':
            'A product variant with this barcode already exists',
        },
      },
    });
  });

  it('falls back to formError when SKU conflict details do not match any submitted variant', async () => {
    createProductGroupMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message: 'Product variant with this SKU already exists.',
        code: 'PRODUCT_VARIANT_SKU_ALREADY_EXISTS',
        details: { SKU: 'OTHER-SKU' },
      },
    });

    await expect(
      submitCreateProduct({
        name: 'Running Shoes',
        description: '',
        category: { id: 2, name: 'Footwear', status: 'ACTIVE' },
        status: 'DRAFT',
        productVariants: [
          {
            attributeValueIds: [],
            barcode: '111',
            description: '',
            name: 'V1',
            sku: 'SHOE-1',
            status: 'DRAFT',
            unitOfMeasurement: pieceUnit,
          },
        ],
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError: 'A product variant with this SKU already exists',
      },
    });
  });

  it('explains the conflict when a variant has several values of one attribute', async () => {
    createProductGroupMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Conflict',
        code: 'MULTIPLE_ATTRIBUTE_VALUES_FOR_SAME_ATTRIBUTE',
      },
    });

    await expect(
      submitCreateProduct({
        name: 'Running Shoes',
        description: '',
        category: { id: 2, name: 'Footwear', status: 'ACTIVE' },
        status: 'DRAFT',
        productVariants: [],
      })
    ).resolves.toMatchObject({
      ok: false,
      error: { formError: 'A variant can have only one value per attribute' },
    });
  });

  it('omits blank product and variant descriptions', async () => {
    createProductGroupMock.mockResolvedValue({
      ok: true,
      data: {
        id: 3,
        name: 'Running Shoes',
        description: '',
        status: 'ACTIVE',
        createdAt: '2026-07-03T07:20:30.291Z',
        category: {
          id: 2,
          name: 'Footwear',
          status: 'ACTIVE',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      },
    });

    await submitCreateProduct({
      name: 'Running Shoes',
      description: '   ',
      category: { id: 2, name: 'Footwear', status: 'ACTIVE' },
      status: 'DRAFT',
      productVariants: [
        {
          attributeValueIds: [],
          barcode: 'barcode-1',
          description: '',
          name: 'Running Shoes',
          sku: 'SHOE-1',
          status: 'ACTIVE',
          unitOfMeasurement: pieceUnit,
        },
      ],
    });

    expect(createProductGroupMock).toHaveBeenCalledWith({
      categoryId: 2,
      name: 'Running Shoes',
      status: 'DRAFT',
      productVariants: [
        {
          attributeValueIds: [],
          barcode: 'barcode-1',
          name: 'Running Shoes',
          sku: 'SHOE-1',
          status: 'ACTIVE',
          unitOfMeasurementId: pieceUnit.id,
        },
      ],
    });
  });
});
