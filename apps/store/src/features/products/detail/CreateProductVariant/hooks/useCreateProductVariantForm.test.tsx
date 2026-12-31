import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { submitCreateProductVariant } from '../utils/submitAction';
import { useCreateProductVariantForm } from './useCreateProductVariantForm';

const pieceUnit = {
  id: 3,
  name: 'Piece',
  symbol: 'pc',
  status: 'ACTIVE' as const,
};

const { addToastMock } = vi.hoisted(() => ({
  addToastMock: vi.fn(),
}));

vi.mock('@ordero/ui', async () => ({
  ...(await vi.importActual<typeof import('@ordero/ui')>('@ordero/ui')),
  useToastManager: () => ({
    add: addToastMock,
  }),
}));

vi.mock('../utils/submitAction', async () => ({
  ...(await vi.importActual<typeof import('../utils/submitAction')>(
    '../utils/submitAction'
  )),
  submitCreateProductVariant: vi.fn(),
}));

const submitCreateProductVariantMock = vi.mocked(submitCreateProductVariant);

type CreateProductVariantFormHarnessProps = {
  onCreated: (variantId?: number) => Promise<void> | void;
  productId: number;
};

const CreateProductVariantFormHarness = ({
  onCreated,
  productId,
}: CreateProductVariantFormHarnessProps) => {
  const { form } = useCreateProductVariantForm({
    onCreated,
    productId,
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit();
      }}
    >
      <form.Field name="name">
        {(field) => (
          <input
            aria-label="Variant name"
            onChange={(event) => field.handleChange(event.target.value)}
            value={field.state.value}
          />
        )}
      </form.Field>
      <button type="submit">Submit</button>
    </form>
  );
};

const { setup } = prepareStoreSetup<CreateProductVariantFormHarnessProps>({
  component: CreateProductVariantFormHarness,
  props: {
    onCreated: vi.fn(),
    productId: 42,
  },
});

const setupCreateProductVariantFormHook = () => {
  const user = userEvent.setup();
  const onCreated = vi.fn();
  setup({
    onCreated,
    productId: 42,
  });

  return {
    nameInput: screen.getByLabelText('Variant name'),
    onCreated,
    submitButton: screen.getByRole('button', { name: 'Submit' }),
    user,
  };
};

describe('useCreateProductVariantForm', () => {
  beforeEach(() => {
    addToastMock.mockClear();
    submitCreateProductVariantMock.mockReset();
  });

  it('shows a success toast and runs onCreated with the created variant id', async () => {
    submitCreateProductVariantMock.mockResolvedValue({
      ok: true,
      data: {
        id: 205,
        sku: 'TEE-BLK-L',
        barcode: '5060891240099',
        unitOfMeasurement: pieceUnit,
        productVariantAttributeValues: [],
      },
    });
    const { nameInput, onCreated, submitButton, user } =
      setupCreateProductVariantFormHook();

    await user.type(nameInput, '  Black L  ');
    await user.click(submitButton);

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(205));
    expect(submitCreateProductVariantMock).toHaveBeenCalledWith({
      productId: 42,
      values: {
        attributeValueIds: [],
        barcode: '',
        description: '',
        name: '  Black L  ',
        sku: '',
        unitOfMeasurement: null,
      },
    });
    expect(addToastMock).toHaveBeenCalledWith({
      description: 'Variant Black L was created',
      type: 'success',
    });
  });

  it('shows an error toast and skips onCreated when submit fails', async () => {
    submitCreateProductVariantMock.mockResolvedValue({
      ok: false,
      error: {
        fieldErrors: {
          sku: 'SKU already exists',
        },
        formError: 'Could not create variant.',
      },
    });
    const { onCreated, submitButton, user } =
      setupCreateProductVariantFormHook();

    await user.click(submitButton);

    await waitFor(() =>
      expect(addToastMock).toHaveBeenCalledWith({
        description: 'Could not create variant.',
        type: 'error',
      })
    );
    expect(onCreated).not.toHaveBeenCalled();
  });
});
