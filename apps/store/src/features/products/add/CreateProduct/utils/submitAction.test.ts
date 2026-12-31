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

  it('returns backend product field errors unchanged', async () => {
    createProductGroupMock.mockResolvedValue({
      ok: false,
      error: {
        status: 422,
        message: 'Product creation failed.',
        fieldErrors: {
          category: 'Category is required.',
          description: 'Description is too long.',
          name: 'Product name already exists.',
          'productVariants[0].sku': 'SKU already exists.',
          'productVariants[1].barcode': 'Barcode already exists.',
        },
      },
    });

    await expect(
      submitCreateProduct({
        name: 'Running Shoes',
        description: 'Lightweight daily trainer',
        category: { id: 2, name: 'Footwear', status: 'ACTIVE' },
        status: 'DRAFT',
        productVariants: [],
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          category: 'Category is required.',
          description: 'Description is too long.',
          name: 'Product name already exists.',
          'productVariants[0].sku': 'SKU already exists.',
          'productVariants[1].barcode': 'Barcode already exists.',
        },
        formError: 'Product creation failed.',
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
