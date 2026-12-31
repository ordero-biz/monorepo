import { act, renderHook, waitFor } from '@testing-library/react';
import { updateProductVariant } from '@/lib/client/api/products';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import {
  productGroupsQueryKeys,
  productVariantsQueryKeys,
} from '@/lib/query/products/productsQueryKeys';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useActivateProductVariant } from './useActivateProductVariant';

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
  updateProductVariant: vi.fn(),
}));

const updateProductVariantMock = vi.mocked(updateProductVariant);

const setupActivateProductVariantHook = () => {
  const onActivated = vi.fn();
  const queryClient = createTestQueryClient();
  const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
  const TestQueryProvider = createTestQueryProvider(queryClient);

  const { result } = renderHook(
    () =>
      useActivateProductVariant({
        onActivated,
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
    onActivated,
    result,
  };
};

describe('useActivateProductVariant', () => {
  beforeEach(() => {
    addToastMock.mockClear();
    updateProductVariantMock.mockReset();
  });

  it('activates the variant, invalidates affected queries, shows success toast, and calls onActivated', async () => {
    updateProductVariantMock.mockResolvedValue({
      ok: true,
      data: {
        id: 102,
        name: 'Classic Cotton Tee Olive M',
        description: 'Olive medium description',
        status: PRODUCT_STATUS.ACTIVE,
        sku: 'TEE-OLV-M',
        barcode: '5060891240014',
        unitOfMeasurement: {
          id: 3,
          name: 'Piece',
          symbol: 'pc',
          status: 'ACTIVE',
        },
        createdAt: '2026-07-03T07:20:30.291Z',
        productVariantAttributeValues: [],
      },
    });
    const { invalidateQueriesSpy, onActivated, result } =
      setupActivateProductVariantHook();

    expect(result.current.isActivating).toBe(false);

    act(() => {
      result.current.handleActivate();
    });

    await waitFor(() =>
      expect(updateProductVariantMock).toHaveBeenCalledWith({
        productVariantId: 102,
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
      description: 'Variant Classic Cotton Tee Olive M was activated',
      type: 'success',
    });
    expect(result.current.isActivating).toBe(false);
  });

  it('shows an error toast and skips invalidation and onActivated when activation fails', async () => {
    updateProductVariantMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Variant cannot be activated right now',
      },
    });
    const { invalidateQueriesSpy, onActivated, result } =
      setupActivateProductVariantHook();

    act(() => {
      result.current.handleActivate();
    });

    await waitFor(() =>
      expect(addToastMock).toHaveBeenCalledWith({
        description: 'Variant cannot be activated right now',
        type: 'error',
      })
    );
    expect(invalidateQueriesSpy).not.toHaveBeenCalled();
    expect(onActivated).not.toHaveBeenCalled();
    expect(result.current.isActivating).toBe(false);
  });
});
