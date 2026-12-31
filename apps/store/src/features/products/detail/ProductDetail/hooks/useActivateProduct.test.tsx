import { act, renderHook, waitFor } from '@testing-library/react';
import { updateProductGroup } from '@/lib/client/api/products';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import {
  productGroupsQueryKeys,
  productVariantsQueryKeys,
} from '@/lib/query/products/productsQueryKeys';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useActivateProduct } from './useActivateProduct';

const { addToastMock } = vi.hoisted(() => ({
  addToastMock: vi.fn(),
}));

vi.mock('@ordero/ui', async () => ({
  ...(await vi.importActual<typeof import('@ordero/ui')>('@ordero/ui')),
  useToastManager: () => ({
    add: addToastMock,
  }),
}));

vi.mock('@/lib/client/api/products', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/products')>(
    '@/lib/client/api/products'
  )),
  updateProductGroup: vi.fn(),
}));

const updateProductGroupMock = vi.mocked(updateProductGroup);

const setupActivateProductHook = () => {
  const onActivated = vi.fn();
  const queryClient = createTestQueryClient();
  const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
  const TestQueryProvider = createTestQueryProvider(queryClient);

  const { result } = renderHook(
    () =>
      useActivateProduct({
        onActivated,
        productId: 42,
        productName: 'Classic Cotton Tee',
      }),
    {
      wrapper: TestQueryProvider,
    }
  );

  return {
    invalidateQueriesSpy,
    onActivated,
    result,
  };
};

describe('useActivateProduct', () => {
  beforeEach(() => {
    addToastMock.mockClear();
    updateProductGroupMock.mockReset();
  });

  it('activates the product, invalidates affected queries, shows success toast, and calls onActivated', async () => {
    updateProductGroupMock.mockResolvedValue({
      ok: true,
      data: {
        id: 42,
        name: 'Classic Cotton Tee',
        description: '280gsm organic cotton',
        status: PRODUCT_STATUS.ACTIVE,
        createdAt: '2026-07-03T07:20:30.291Z',
        category: {
          id: 2,
          name: 'Apparel',
          status: 'ACTIVE',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      },
    });
    const { invalidateQueriesSpy, onActivated, result } =
      setupActivateProductHook();

    expect(result.current.isActivating).toBe(false);

    act(() => {
      result.current.handleActivate();
    });

    await waitFor(() =>
      expect(updateProductGroupMock).toHaveBeenCalledWith({
        productGroupId: 42,
        status: PRODUCT_STATUS.ACTIVE,
      })
    );
    await waitFor(() => expect(onActivated).toHaveBeenCalledTimes(1));
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productGroupsQueryKeys.list,
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productGroupsQueryKeys.detail(42),
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productVariantsQueryKeys.list,
    });
    expect(addToastMock).toHaveBeenCalledWith({
      description: 'Product Classic Cotton Tee was activated',
      type: 'success',
    });
    expect(result.current.isActivating).toBe(false);
  });

  it('shows an error toast and skips onActivated when activation fails', async () => {
    updateProductGroupMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Product cannot be activated right now',
      },
    });
    const { invalidateQueriesSpy, onActivated, result } =
      setupActivateProductHook();

    act(() => {
      result.current.handleActivate();
    });

    await waitFor(() =>
      expect(addToastMock).toHaveBeenCalledWith({
        description: 'Product cannot be activated right now',
        type: 'error',
      })
    );
    expect(invalidateQueriesSpy).not.toHaveBeenCalled();
    expect(onActivated).not.toHaveBeenCalled();
    expect(result.current.isActivating).toBe(false);
  });
});
