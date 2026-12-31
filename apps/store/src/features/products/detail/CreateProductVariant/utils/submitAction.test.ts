import { createProductVariants } from '@/lib/client/api/products';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { submitCreateProductVariant } from './submitAction';

const pieceUnit = {
  id: 3,
  name: 'Piece',
  symbol: 'pc',
  status: 'ACTIVE' as const,
};

vi.mock('@/lib/client/api/products', () => ({
  createProductVariants: vi.fn(),
}));

describe('submitCreateProductVariant', () => {
  beforeEach(() => {
    vi.mocked(createProductVariants).mockReset();
  });

  it('omits blank description and empty attributes and creates a Draft variant', async () => {
    vi.mocked(createProductVariants).mockResolvedValue({
      ok: true,
      data: [
        {
          id: 201,
          sku: 'TEE-BLK-L',
          barcode: '5060891240099',
          unitOfMeasurement: pieceUnit,
          productVariantAttributeValues: [],
        },
      ],
    });

    const result = await submitCreateProductVariant({
      productId: 42,
      values: {
        attributeValueIds: [],
        barcode: ' 5060891240099 ',
        description: '   ',
        name: ' Black L ',
        sku: ' TEE-BLK-L ',
        unitOfMeasurement: pieceUnit,
      },
    });

    expect(result).toEqual({
      ok: true,
      data: {
        id: 201,
        sku: 'TEE-BLK-L',
        barcode: '5060891240099',
        unitOfMeasurement: pieceUnit,
        productVariantAttributeValues: [],
      },
    });
    expect(createProductVariants).toHaveBeenCalledWith({
      productGroupId: 42,
      variants: [
        {
          barcode: '5060891240099',
          name: 'Black L',
          sku: 'TEE-BLK-L',
          status: PRODUCT_STATUS.DRAFT,
          unitOfMeasurementId: pieceUnit.id,
        },
      ],
    });
  });

  it('sends trimmed description and sorted deduplicated attributeValueIds when provided', async () => {
    vi.mocked(createProductVariants).mockResolvedValue({
      ok: true,
      data: [
        {
          id: 202,
          sku: 'TEE-BLK-L',
          barcode: '5060891240099',
          unitOfMeasurement: pieceUnit,
          productVariantAttributeValues: [],
        },
      ],
    });

    await submitCreateProductVariant({
      productId: 42,
      values: {
        attributeValueIds: [21, 11, 21],
        barcode: '5060891240099',
        description: '  Heavyweight cotton  ',
        name: 'Black L',
        sku: 'TEE-BLK-L',
        unitOfMeasurement: pieceUnit,
      },
    });

    expect(createProductVariants).toHaveBeenCalledWith({
      productGroupId: 42,
      variants: [
        {
          attributeValueIds: [11, 21],
          barcode: '5060891240099',
          description: 'Heavyweight cotton',
          name: 'Black L',
          sku: 'TEE-BLK-L',
          status: PRODUCT_STATUS.DRAFT,
          unitOfMeasurementId: pieceUnit.id,
        },
      ],
    });
  });

  it('normalizes array-indexed backend field errors to form field names', async () => {
    vi.mocked(createProductVariants).mockResolvedValue({
      ok: false,
      error: {
        status: 422,
        message: 'Validation failed',
        fieldErrors: {
          '[0].sku': 'SKU already exists',
          'variants[0].barcode': 'Barcode already exists',
          'productVariants[0].name': 'Variant name is invalid',
        },
      },
    });

    await expect(
      submitCreateProductVariant({
        productId: 42,
        values: {
          attributeValueIds: [11],
          barcode: '5060891240099',
          description: 'Desc',
          name: 'Black L',
          sku: 'TEE-BLK-L',
          unitOfMeasurement: pieceUnit,
        },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          barcode: 'Barcode already exists',
          name: 'Variant name is invalid',
          sku: 'SKU already exists',
        },
        formError: 'Validation failed',
      },
    });
  });
});
