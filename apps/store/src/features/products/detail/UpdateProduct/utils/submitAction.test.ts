import { updateProductGroup } from '@/lib/client/api/products';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { submitUpdateProduct } from './submitAction';

vi.mock('@/lib/client/api/products', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/products')>(
    '@/lib/client/api/products'
  )),
  updateProductGroup: vi.fn(),
}));

const updateProductGroupMock = vi.mocked(updateProductGroup);

const product = {
  id: 42,
  name: 'Heavyweight Cotton Tee',
  description: '',
  status: PRODUCT_STATUS.DRAFT,
  createdAt: '2026-07-03T07:20:30.291Z',
  category: {
    id: 2,
    name: 'Apparel',
    status: 'ACTIVE' as const,
    createdAt: '2026-07-01T07:20:30.291Z',
  },
};

describe('submitUpdateProduct', () => {
  beforeEach(() => {
    updateProductGroupMock.mockReset();
  });

  it('forwards prepared product update fields and returns updated data', async () => {
    updateProductGroupMock.mockResolvedValue({
      ok: true,
      data: product,
    });

    await expect(
      submitUpdateProduct({
        productId: 42,
        submitData: { description: null, name: 'Heavyweight Cotton Tee' },
      })
    ).resolves.toEqual({
      ok: true,
      data: product,
    });

    expect(updateProductGroupMock).toHaveBeenCalledWith({
      description: null,
      name: 'Heavyweight Cotton Tee',
      productGroupId: 42,
    });
  });

  it('maps VALIDATION_ERROR field codes and categoryId to form field names', async () => {
    updateProductGroupMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          categoryId: { code: 'CATEGORY_INVALID' },
          name: { code: 'PRODUCT_NAME_MUST_NOT_BE_BLANK' },
        },
      },
    });

    await expect(
      submitUpdateProduct({
        productId: 42,
        submitData: { categoryId: 9, name: '' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          category: 'This field needs attention.',
          name: 'Product name is required',
        },
      },
    });
  });

  it('maps PRODUCT_NAME_ALREADY_EXISTS to name without formError', async () => {
    updateProductGroupMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Product with this name already exists.',
        code: 'PRODUCT_NAME_ALREADY_EXISTS',
        details: { name: 'Classic Cotton Tee' },
      },
    });

    await expect(
      submitUpdateProduct({
        productId: 42,
        submitData: { name: 'Classic Cotton Tee' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'A product with this name already exists',
        },
      },
    });
  });
});
