import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { deleteProductGroup } from '@/lib/client/api/products';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { useDeleteProduct } from './useDeleteProduct';

vi.mock('@/lib/client/api/products', () => ({
  deleteProductGroup: vi.fn(),
}));

type HarnessProps = {
  onDeleted: () => Promise<void> | void;
  productId?: number;
  productName?: string;
};

const DeleteProductHarness = ({
  onDeleted,
  productId = 42,
  productName = 'Classic Cotton Tee',
}: HarnessProps) => {
  const { handleDelete, isDeleting } = useDeleteProduct({
    onDeleted,
    productId,
    productName,
  });

  return (
    <button disabled={isDeleting} onClick={handleDelete} type="button">
      Trigger delete
    </button>
  );
};

const { setup } = prepareStoreSetup<HarnessProps>({
  component: DeleteProductHarness,
  props: {
    onDeleted: vi.fn(),
  },
});

describe('useDeleteProduct', () => {
  beforeEach(() => {
    vi.mocked(deleteProductGroup).mockReset();
  });

  it('shows a success toast and runs onDeleted after deleting a product', async () => {
    const onDeleted = vi.fn();
    vi.mocked(deleteProductGroup).mockResolvedValue({
      ok: true,
      data: undefined,
    });

    const user = userEvent.setup();
    setup({ onDeleted });

    await user.click(screen.getByRole('button', { name: 'Trigger delete' }));

    await waitFor(() => {
      expect(deleteProductGroup).toHaveBeenCalledWith(42);
    });
    await waitFor(() => {
      expect(onDeleted).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByText('Product Classic Cotton Tee was deleted')
    ).toBeVisible();
  });

  it('shows an error toast and skips onDeleted when deletion fails', async () => {
    const onDeleted = vi.fn();
    vi.mocked(deleteProductGroup).mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Only draft products can be deleted.',
      },
    });

    const user = userEvent.setup();
    setup({ onDeleted });

    await user.click(screen.getByRole('button', { name: 'Trigger delete' }));

    expect(
      await screen.findByText('Only draft products can be deleted.')
    ).toBeVisible();
    expect(onDeleted).not.toHaveBeenCalled();
  });
});
