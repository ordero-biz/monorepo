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

  it('maps backend field errors and form error message on failure', async () => {
    updateProductGroupMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Validation failed',
        fieldErrors: {
          categoryId: 'Category must be active',
          name: 'Product name already exists',
        },
      },
    });

    await expect(
      submitUpdateProduct({
        productId: 42,
        submitData: { categoryId: 9, name: 'Classic Cotton Tee' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          categoryId: 'Category must be active',
          name: 'Product name already exists',
        },
        formError: 'Validation failed',
      },
    });
  });
});
