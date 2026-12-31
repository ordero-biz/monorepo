import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductVariant } from '@/lib/domain/products/types';
import { prepareFormHookTestSetup } from '@/test/prepareFormHookTestSetup';
import { getProductVariantUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateProductVariant } from '../utils/submitAction';
import { useUpdateProductVariantForm } from './useUpdateProductVariantForm';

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
  getProductVariantUpdateChanges: vi.fn(),
}));

vi.mock('../utils/submitAction', async () => ({
  ...(await vi.importActual<typeof import('../utils/submitAction')>(
    '../utils/submitAction'
  )),
  submitUpdateProductVariant: vi.fn(),
}));

const getProductVariantUpdateChangesMock = vi.mocked(
  getProductVariantUpdateChanges
);
const submitUpdateProductVariantMock = vi.mocked(submitUpdateProductVariant);

const variant: ProductVariant = {
  id: 102,
  name: 'Classic Cotton Tee Olive M',
  description: 'Olive medium description',
  status: PRODUCT_STATUS.DRAFT,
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
};

const { setup } = prepareFormHookTestSetup({
  hookProps: {
    onNoChanges: vi.fn(),
    onUpdated: vi.fn(),
    variant,
  },
  useFormHook: useUpdateProductVariantForm,
});

const setupUpdateProductVariantFormHook = () => {
  const user = userEvent.setup();
  const result = setup({
    hookProps: {
      onNoChanges: vi.fn(),
      onUpdated: vi.fn(),
      variant,
    },
  });

  return {
    onNoChanges: result.hookProps.onNoChanges,
    onUpdated: result.hookProps.onUpdated,
    submitButton: screen.getByRole('button', { name: 'Submit' }),
    user,
  };
};

describe('useUpdateProductVariantForm', () => {
  beforeEach(() => {
    addToastMock.mockClear();
    getProductVariantUpdateChangesMock.mockReset();
    submitUpdateProductVariantMock.mockReset();
  });

  it('calls onNoChanges without submitting when there are no changes', async () => {
    getProductVariantUpdateChangesMock.mockReturnValue(undefined);
    const { onNoChanges, onUpdated, submitButton, user } =
      setupUpdateProductVariantFormHook();

    await user.click(submitButton);

    await waitFor(() => expect(onNoChanges).toHaveBeenCalledTimes(1));
    expect(submitUpdateProductVariantMock).not.toHaveBeenCalled();
    expect(onUpdated).not.toHaveBeenCalled();
    expect(addToastMock).not.toHaveBeenCalled();
  });

  it('shows a success toast and runs onUpdated after a successful submit', async () => {
    getProductVariantUpdateChangesMock.mockReturnValue({
      name: 'Classic Cotton Tee Forest M',
    });
    submitUpdateProductVariantMock.mockResolvedValue({
      ok: true,
      data: {
        ...variant,
        name: 'Classic Cotton Tee Forest M',
      },
    });
    const { onNoChanges, onUpdated, submitButton, user } =
      setupUpdateProductVariantFormHook();

    await user.click(submitButton);

    await waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(1));
    expect(submitUpdateProductVariantMock).toHaveBeenCalledWith({
      submitData: {
        name: 'Classic Cotton Tee Forest M',
      },
      variantId: 102,
    });
    expect(addToastMock).toHaveBeenCalledWith({
      description: 'Variant Classic Cotton Tee Forest M was updated',
      type: 'success',
    });
    expect(onNoChanges).not.toHaveBeenCalled();
  });

  it('shows an error toast and skips onUpdated when submit fails', async () => {
    getProductVariantUpdateChangesMock.mockReturnValue({
      sku: 'DUP-SKU',
    });
    submitUpdateProductVariantMock.mockResolvedValue({
      ok: false,
      error: {
        fieldErrors: {
          sku: 'SKU already exists',
        },
        formError: 'Could not update variant.',
      },
    });
    const { onNoChanges, onUpdated, submitButton, user } =
      setupUpdateProductVariantFormHook();

    await user.click(submitButton);

    await waitFor(() =>
      expect(addToastMock).toHaveBeenCalledWith({
        description: 'Could not update variant.',
        type: 'error',
      })
    );
    expect(onUpdated).not.toHaveBeenCalled();
    expect(onNoChanges).not.toHaveBeenCalled();
  });
});
