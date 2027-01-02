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

  it('normalizes request[0].* and array-indexed VALIDATION_ERROR keys to form field names', async () => {
    vi.mocked(createProductVariants).mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          'request[0].sku': { code: 'PRODUCT_VARIANT_SKU_MUST_NOT_BE_BLANK' },
          'request[0].barcode': {
            code: 'PRODUCT_VARIANT_BARCODE_MUST_NOT_BE_BLANK',
          },
          'request[0].name': { code: 'PRODUCT_VARIANT_NAME_MUST_NOT_BE_BLANK' },
          'request[0].unitOfMeasurementId': {
            code: 'PRODUCT_VARIANT_UNIT_OF_MEASUREMENT_ID_CANNOT_BE_NULL',
          },
        },
      },
    });

    await expect(
      submitCreateProductVariant({
        productId: 42,
        values: {
          attributeValueIds: [11],
          barcode: '',
          description: 'Desc',
          name: '',
          sku: '',
          unitOfMeasurement: pieceUnit,
        },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          barcode: 'Barcode is required',
          name: 'Product variant name is required',
          sku: 'SKU is required',
          unitOfMeasurement: 'Unit of measurement is required',
        },
      },
    });
  });

  it('maps SKU and barcode 409 conflicts to their fields without formError', async () => {
    vi.mocked(createProductVariants).mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message: 'Product variant with this SKU already exists.',
        code: 'PRODUCT_VARIANT_SKU_ALREADY_EXISTS',
        details: { SKU: 'TEE-BLK-L' },
      },
    });

    await expect(
      submitCreateProductVariant({
        productId: 42,
        values: {
          attributeValueIds: [],
          barcode: '5060891240099',
          description: '',
          name: 'Black L',
          sku: 'TEE-BLK-L',
          unitOfMeasurement: pieceUnit,
        },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          sku: 'A product variant with this SKU already exists',
        },
      },
    });

    vi.mocked(createProductVariants).mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message: 'Product variant with this barcode already exists.',
        code: 'PRODUCT_VARIANT_BARCODE_ALREADY_EXISTS',
        details: { barcode: '5060891240099' },
      },
    });

    await expect(
      submitCreateProductVariant({
        productId: 42,
        values: {
          attributeValueIds: [],
          barcode: '5060891240099',
          description: '',
          name: 'Black L',
          sku: 'TEE-BLK-L',
          unitOfMeasurement: pieceUnit,
        },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          barcode: 'A product variant with this barcode already exists',
        },
      },
    });
  });
});
