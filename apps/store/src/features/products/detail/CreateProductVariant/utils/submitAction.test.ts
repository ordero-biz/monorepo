import { createProductVariants } from '@/lib/client/api/products';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { submitCreateProductVariant } from './submitAction';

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
      },
    });

    expect(result).toEqual({
      ok: true,
      data: {
        id: 201,
        sku: 'TEE-BLK-L',
        barcode: '5060891240099',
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
        },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          sku: 'SKU already exists',
        },
        formError: 'Validation failed',
      },
    });
  });
});
