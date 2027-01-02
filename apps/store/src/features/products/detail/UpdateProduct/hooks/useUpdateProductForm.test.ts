import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductGroupDetails } from '@/lib/domain/products/types';
import { prepareFormHookTestSetup } from '@/test/prepareFormHookTestSetup';
import { getProductUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateProduct } from '../utils/submitAction';
import { useUpdateProductForm } from './useUpdateProductForm';

const { addToastMock } = vi.hoisted(() => ({
  addToastMock: vi.fn(),
}));

vi.mock('@ordero/ui', async () => ({
  ...(await vi.importActual<typeof import('@ordero/ui')>('@ordero/ui')),
  useToastManager: () => ({
    add: addToastMock,
  }),
}));

vi.mock('../utils/getUpdateChanges', async () => ({
  ...(await vi.importActual<typeof import('../utils/getUpdateChanges')>(
    '../utils/getUpdateChanges'
  )),
  getProductUpdateChanges: vi.fn(),
}));

vi.mock('../utils/submitAction', async () => ({
  ...(await vi.importActual<typeof import('../utils/submitAction')>(
    '../utils/submitAction'
  )),
  submitUpdateProduct: vi.fn(),
}));

const getProductUpdateChangesMock = vi.mocked(getProductUpdateChanges);
const submitUpdateProductMock = vi.mocked(submitUpdateProduct);

const product: ProductGroupDetails = {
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
};

const { setup } = prepareFormHookTestSetup({
  hookProps: {
    onNoChanges: vi.fn(),
    onUpdated: vi.fn(),
    product,
  },
  useFormHook: useUpdateProductForm,
});

const setupUpdateProductFormHook = () => {
  const user = userEvent.setup();
  const result = setup({
    hookProps: {
      onNoChanges: vi.fn(),
      onUpdated: vi.fn(),
      product,
    },
  });

  return {
    onNoChanges: result.hookProps.onNoChanges,
    onUpdated: result.hookProps.onUpdated,
    submitButton: screen.getByRole('button', { name: 'Submit' }),
    user,
  };
};

describe('useUpdateProductForm', () => {
  beforeEach(() => {
    addToastMock.mockClear();
    getProductUpdateChangesMock.mockReset();
    submitUpdateProductMock.mockReset();
  });

  it('calls onNoChanges without submitting when there are no changes', async () => {
    getProductUpdateChangesMock.mockReturnValue(undefined);
    const { onNoChanges, onUpdated, submitButton, user } =
      setupUpdateProductFormHook();

    await user.click(submitButton);

    await waitFor(() => expect(onNoChanges).toHaveBeenCalledTimes(1));
    expect(submitUpdateProductMock).not.toHaveBeenCalled();
    expect(onUpdated).not.toHaveBeenCalled();
    expect(addToastMock).not.toHaveBeenCalled();
  });

  it('shows a success toast and runs onUpdated after a successful submit', async () => {
    getProductUpdateChangesMock.mockReturnValue({
      name: 'Heavyweight Cotton Tee',
    });
    submitUpdateProductMock.mockResolvedValue({
      ok: true,
      data: {
        ...product,
        name: 'Heavyweight Cotton Tee',
      },
    });
    const { onNoChanges, onUpdated, submitButton, user } =
      setupUpdateProductFormHook();

    await user.click(submitButton);

    await waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(1));
    expect(submitUpdateProductMock).toHaveBeenCalledWith({
      productId: 42,
      submitData: {
        name: 'Heavyweight Cotton Tee',
      },
    });
    expect(addToastMock).toHaveBeenCalledWith({
      description: 'Product Heavyweight Cotton Tee was updated',
      type: 'success',
    });
    expect(onNoChanges).not.toHaveBeenCalled();
  });

  it('shows an error toast and skips onUpdated when submit fails', async () => {
    getProductUpdateChangesMock.mockReturnValue({
      categoryId: 9,
      name: 'Heavyweight Cotton Tee',
    });
    submitUpdateProductMock.mockResolvedValue({
      ok: false,
      error: {
        fieldErrors: {
          category: 'Category must be active',
          name: 'A product with this name already exists',
        },
        formError: 'Could not update product.',
      },
    });
    const { onNoChanges, onUpdated, submitButton, user } =
      setupUpdateProductFormHook();

    await user.click(submitButton);

    await waitFor(() =>
      expect(addToastMock).toHaveBeenCalledWith({
        description: 'Could not update product.',
        type: 'error',
      })
    );
    expect(onUpdated).not.toHaveBeenCalled();
    expect(onNoChanges).not.toHaveBeenCalled();
  });
});
