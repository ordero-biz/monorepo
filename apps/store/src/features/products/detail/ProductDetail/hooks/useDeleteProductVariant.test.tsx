import { act, renderHook, waitFor } from '@testing-library/react';
import { deleteProductVariant } from '@/lib/client/api/products';
import {
  productGroupsQueryKeys,
  productVariantsQueryKeys,
} from '@/lib/query/products/productsQueryKeys';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useDeleteProductVariant } from './useDeleteProductVariant';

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
  deleteProductVariant: vi.fn(),
}));

const deleteProductVariantMock = vi.mocked(deleteProductVariant);

const setupDeleteProductVariantHook = () => {
  const onDeleted = vi.fn();
  const queryClient = createTestQueryClient();
  const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
  const TestQueryProvider = createTestQueryProvider(queryClient);

  const { result } = renderHook(
    () =>
      useDeleteProductVariant({
        onDeleted,
        productId: 42,
        variantId: 102,
        variantName: 'Classic Cotton Tee Olive M',
      }),
    {
      wrapper: TestQueryProvider,
    }
  );

  return {
    invalidateQueriesSpy,
    onDeleted,
    result,
  };
};

describe('useDeleteProductVariant', () => {
  beforeEach(() => {
    addToastMock.mockClear();
    deleteProductVariantMock.mockReset();
  });

  it('deletes the variant, invalidates affected queries, shows success toast, and calls onDeleted', async () => {
    deleteProductVariantMock.mockResolvedValue({
      ok: true,
      data: undefined,
    });
    const { invalidateQueriesSpy, onDeleted, result } =
      setupDeleteProductVariantHook();

    expect(result.current.isDeleting).toBe(false);

    act(() => {
      result.current.handleDelete();
    });

    await waitFor(() =>
      expect(deleteProductVariantMock).toHaveBeenCalledWith(102)
    );
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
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
      description: 'Variant Classic Cotton Tee Olive M was deleted',
      type: 'success',
    });
    expect(result.current.isDeleting).toBe(false);
  });

  it('shows an error toast and skips invalidation and onDeleted when deletion fails', async () => {
    deleteProductVariantMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Active variants cannot be deleted',
      },
    });
    const { invalidateQueriesSpy, onDeleted, result } =
      setupDeleteProductVariantHook();

    act(() => {
      result.current.handleDelete();
    });

    await waitFor(() =>
      expect(addToastMock).toHaveBeenCalledWith({
        description: 'Active variants cannot be deleted',
        type: 'error',
      })
    );
    expect(invalidateQueriesSpy).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
    expect(result.current.isDeleting).toBe(false);
  });
});
