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

  it('returns fieldErrors and formError on failure', async () => {
    vi.mocked(updateProductVariant).mockResolvedValue({
      ok: false,
      error: {
        status: 422,
        message: 'Validation failed',
        fieldErrors: {
          sku: 'SKU already exists',
        },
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
          sku: 'SKU already exists',
        },
        formError: 'Validation failed',
      },
    });
  });
});
