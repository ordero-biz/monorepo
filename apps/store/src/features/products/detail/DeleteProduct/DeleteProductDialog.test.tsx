import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { deleteProductGroup } from '@/lib/client/api/products';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductGroupDetails } from '@/lib/domain/products/types';
import {
  productGroupsQueryKeys,
  productVariantsQueryKeys,
} from '@/lib/query/products/productsQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { DeleteProductDialog } from './DeleteProductDialog';
import type { DeleteProductDialogProps } from './types';

vi.mock('@/lib/client/api/products', () => ({
  deleteProductGroup: vi.fn(),
}));

const productFixture: ProductGroupDetails = {
  id: 42,
  name: 'Classic Cotton Tee',
  description: '280gsm organic cotton',
  status: PRODUCT_STATUS.DRAFT,
  createdAt: '2026-07-03T07:20:30.291Z',
  category: {
    id: 2,
    name: 'Apparel',
    status: 'ACTIVE',
    createdAt: '2026-07-01T07:20:30.291Z',
  },
  productVariants: [
    {
      id: 101,
      name: 'Classic Cotton Tee S',
      description: '',
      status: PRODUCT_STATUS.DRAFT,
      sku: 'TEE-S',
      barcode: '123456',
      unitOfMeasurement: {
        id: 3,
        name: 'Piece',
        symbol: 'pc',
        status: 'ACTIVE',
      },
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [],
    },
    {
      id: 102,
      name: 'Classic Cotton Tee M',
      description: '',
      status: PRODUCT_STATUS.DRAFT,
      sku: 'TEE-M',
      barcode: '123457',
      unitOfMeasurement: {
        id: 3,
        name: 'Piece',
        symbol: 'pc',
        status: 'ACTIVE',
      },
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [],
    },
  ],
};

const { setup } = prepareStoreSetup<DeleteProductDialogProps>({
  component: DeleteProductDialog,
  props: {
    onDeleted: vi.fn(),
    onOpenChange: vi.fn(),
    open: true,
    product: productFixture,
  },
});

describe('DeleteProductDialog', () => {
  beforeEach(() => {
    vi.mocked(deleteProductGroup).mockReset();
  });

  it('deletes the product, cleans up caches, and invokes callbacks on confirmation', async () => {
    const onDeleted = vi.fn();
    const onOpenChange = vi.fn();
    vi.mocked(deleteProductGroup).mockResolvedValue({
      ok: true,
      data: undefined,
    });

    const user = userEvent.setup();
    const { queryClient } = setup({ onDeleted, onOpenChange });
    const removeQueriesSpy = vi.spyOn(queryClient, 'removeQueries');
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const dialog = screen.getByRole('dialog', { name: 'Delete product' });
    expect(
      within(dialog).getByText(/This will also delete its 2 variants/i)
    ).toBeVisible();

    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(deleteProductGroup).toHaveBeenCalledWith(42);
    });
    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
    expect(removeQueriesSpy).toHaveBeenCalledWith({
      queryKey: productGroupsQueryKeys.detail(42),
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productGroupsQueryKeys.list,
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productVariantsQueryKeys.list,
    });
    expect(onDeleted).toHaveBeenCalledTimes(1);
  });

  it('prevents dismissing the dialog while deletion is in progress', async () => {
    let resolveDelete: (() => void) | undefined;
    vi.mocked(deleteProductGroup).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDelete = () => resolve({ ok: true, data: undefined });
        })
    );
    const onOpenChange = vi.fn();

    const user = userEvent.setup();
    setup({ onOpenChange });

    const dialog = screen.getByRole('dialog', { name: 'Delete product' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(
      within(dialog).getByRole('button', { name: 'Deleting...' })
    ).toBeDisabled();
    expect(
      within(dialog).getByRole('button', { name: 'Cancel' })
    ).toBeDisabled();

    await user.keyboard('{Escape}');
    expect(onOpenChange).not.toHaveBeenCalled();

    resolveDelete?.();
    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });
});
