import { updateProductVariant } from '@/lib/client/api/products';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { submitUpdateProductVariant } from './submitAction';

vi.mock('@/lib/client/api/products', () => ({
  updateProductVariant: vi.fn(),
}));

describe('submitUpdateProductVariant', () => {
  beforeEach(() => {
    vi.mocked(updateProductVariant).mockReset();
  });

  it('returns updated variant data on success', async () => {
    const variant = {
      id: 102,
      name: 'Olive M Updated',
      description: '',
      status: PRODUCT_STATUS.DRAFT,
      sku: 'TEE-OLV-M',
      barcode: '5060891240014',
      unitOfMeasurement: {
        id: 3,
        name: 'Piece',
        symbol: 'pc',
        status: 'ACTIVE' as const,
      },
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [],
    };

    vi.mocked(updateProductVariant).mockResolvedValue({
      ok: true,
      data: variant,
    });

    await expect(
      submitUpdateProductVariant({
        submitData: { name: 'Olive M Updated' },
        variantId: 102,
      })
    ).resolves.toEqual({
      ok: true,
      data: variant,
    });
  });

  it('maps VALIDATION_ERROR field codes and unitOfMeasurementId on failure', async () => {
    vi.mocked(updateProductVariant).mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          name: { code: 'PRODUCT_VARIANT_NAME_MUST_NOT_BE_BLANK' },
          sku: { code: 'PRODUCT_VARIANT_SKU_MUST_NOT_BE_BLANK' },
          barcode: { code: 'PRODUCT_VARIANT_BARCODE_MUST_NOT_BE_BLANK' },
          unitOfMeasurementId: {
            code: 'PRODUCT_VARIANT_UNIT_OF_MEASUREMENT_ID_CANNOT_BE_NULL',
          },
        },
      },
    });

    await expect(
      submitUpdateProductVariant({
        submitData: { name: '', sku: '', barcode: '' },
        variantId: 102,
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

  it('maps PRODUCT_VARIANT_SKU_ALREADY_EXISTS to sku without formError', async () => {
    vi.mocked(updateProductVariant).mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Product variant with this SKU already exists.',
        code: 'PRODUCT_VARIANT_SKU_ALREADY_EXISTS',
        details: { SKU: 'DUPLICATE' },
      },
    });

    await expect(
      submitUpdateProductVariant({
        submitData: { sku: 'DUPLICATE' },
        variantId: 102,
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          sku: 'A product variant with this SKU already exists',
        },
      },
    });
  });

  it('maps barcode and attribute conflicts to their form fields without formError', async () => {
    vi.mocked(updateProductVariant).mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message: 'Product variant with this barcode already exists.',
        code: 'PRODUCT_VARIANT_BARCODE_ALREADY_EXISTS',
        details: { barcode: '5060891240014' },
      },
    });

    await expect(
      submitUpdateProductVariant({
        submitData: { barcode: '5060891240014' },
        variantId: 102,
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          barcode: 'A product variant with this barcode already exists',
        },
      },
    });

    vi.mocked(updateProductVariant).mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message: 'Conflict',
        code: 'MULTIPLE_ATTRIBUTE_VALUES_FOR_SAME_ATTRIBUTE',
      },
    });

    await expect(
      submitUpdateProductVariant({
        submitData: { attributeValueIds: [1, 2] },
        variantId: 102,
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          attributeValueIds: 'A variant can have only one value per attribute',
        },
      },
    });
  });
});
