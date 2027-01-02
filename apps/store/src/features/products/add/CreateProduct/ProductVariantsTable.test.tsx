import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useLayoutEffect, useState } from 'react';
import { createProductGroup } from '@/lib/client/api/products';
import type { AttributeDropdown } from '@/lib/domain/attributes/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { useCreateProductForm } from './hooks/useCreateProductForm';
import { ProductVariantsTable } from './ProductVariantsTable';
import type { CreateProductVariantValues } from './types';
import { toReviewVariants } from './utils/entryCollection';
import { validateMultipleProductsConfiguration } from './utils/validations';

vi.mock('@/lib/client/api/products', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/products')>(
    '@/lib/client/api/products'
  )),
  createProductGroup: vi.fn(),
}));

const pasteValue = async (
  user: ReturnType<typeof userEvent.setup>,
  control: HTMLElement,
  value: string
) => {
  await user.click(control);
  await user.paste(value);
};
const attributes: AttributeDropdown[] = [
  {
    id: 1,
    name: 'Color',
    sortOrder: 0,
    status: 'ACTIVE',
    createdAt: '2026-10-21T00:00:00Z',
    attributeValues: [
      {
        id: 1,
        name: 'Blue',
        sortOrder: 0,
        status: 'ACTIVE',
        createdAt: '2026-10-21T00:00:00Z',
      },
      {
        id: 2,
        name: 'Red',
        sortOrder: 1,
        status: 'ACTIVE',
        createdAt: '2026-10-21T00:00:00Z',
      },
    ],
  },
];

const validateConfiguration = vi.fn(validateMultipleProductsConfiguration);

const pieceUnit = {
  id: 3,
  name: 'Piece',
  symbol: 'pc',
  status: 'ACTIVE' as const,
};

const VariantTableFixture = ({
  scenario = 'incomplete',
}: {
  scenario?: 'incomplete' | 'duplicates' | 'valid';
}) => {
  const { form, submitProductForm } = useCreateProductForm({
    onCreated: vi.fn(),
    validateConfiguration,
  });
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    form.setFieldValue('name', 'Coffee');
    form.setFieldValue('category', {
      id: 1,
      name: 'Coffee and tea',
      status: 'ACTIVE',
    });
    form.setFieldValue(
      'productVariants',
      toReviewVariants([
        {
          name: 'Coffee',
          sku: 'COFFEE-1',
          barcode: '123456',
          description: 'Preserved description',
          status: 'DRAFT',
          attributeValueIds:
            scenario === 'valid' ? [2] : scenario === 'duplicates' ? [1] : [],
          unitOfMeasurement: pieceUnit,
        },
        {
          name: 'Tea',
          sku: scenario === 'incomplete' ? '' : 'TEA-1',
          barcode: scenario === 'incomplete' ? '' : '654321',
          description: '',
          status: 'DRAFT',
          attributeValueIds: [1],
          unitOfMeasurement: pieceUnit,
        },
      ])
    );
    setReady(true);
  }, [form, scenario]);

  return ready ? (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submitProductForm();
      }}
    >
      <ProductVariantsTable
        productVariantsCreationForm={form}
        generatedAttributes={attributes}
        generationMode="many"
      />
      <button type="submit">Create product</button>
    </form>
  ) : null;
};

const { setup } = prepareStoreSetup({
  component: () => <VariantTableFixture />,
});

const { setup: setupValid } = prepareStoreSetup({
  component: () => <VariantTableFixture scenario="valid" />,
});

it('keeps column edits and expanded details bound to the same variant', async () => {
  const user = userEvent.setup();
  setupValid();
  await user.click(screen.getByLabelText('Show details: Tea'));
  const name = screen.getByLabelText('Variant name for variant 2');
  await user.clear(name);
  await pasteValue(user, name, 'Green tea');
  expect(name).toHaveFocus();
  const barcode = screen.getByLabelText('Barcode for variant 2');
  await user.clear(barcode);
  await pasteValue(user, barcode, '987654');
  await pasteValue(
    user,
    screen.getByRole('textbox', { name: 'Description' }),
    'Fresh'
  );
  await user.click(screen.getByLabelText('Hide details: Green tea'));
  await user.click(screen.getByLabelText('Show details: Coffee'));
  expect(screen.getByLabelText('Barcode for variant 1')).toHaveValue('123456');
  expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
    'Preserved description'
  );
  await user.click(screen.getByLabelText('Hide details: Coffee'));
  await user.click(screen.getByLabelText('Show details: Green tea'));
  expect(screen.getByLabelText('Barcode for variant 2')).toHaveValue('987654');
  expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
    'Fresh'
  );
});

const delaySubmission = () => {
  let rejectSubmission!: () => void;
  const result = new Promise<Awaited<ReturnType<typeof createProductGroup>>>(
    (resolve) => {
      rejectSubmission = () =>
        resolve({ ok: false, error: { status: 500, message: 'Try again' } });
    }
  );
  vi.mocked(createProductGroup).mockReturnValueOnce(result);
  return rejectSubmission;
};

it('prevents attribute changes until a failed submission finishes', async () => {
  const user = userEvent.setup();
  const finish = delaySubmission();
  setupValid();
  await user.click(screen.getByLabelText('Show details: Coffee'));
  const group = screen.getByRole('group', { name: 'Attributes for Coffee' });
  const edit = within(group).getByRole('button', {
    name: 'Edit attributes for Coffee',
  });
  const remove = within(group).getByRole('button', { name: 'Remove Red' });
  await user.click(screen.getByRole('button', { name: 'Create product' }));
  await waitFor(() => expect(edit).toBeDisabled());
  expect(remove).toBeDisabled();
  await user.click(remove);
  await user.click(edit);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await act(async () => finish());
  await waitFor(() => expect(edit).toBeEnabled());
  expect(remove).toBeEnabled();
  await user.click(edit);
  expect(screen.getByRole('combobox', { name: 'Color' })).toHaveValue('Red');
});

it('keeps an open attribute draft separate while creation is pending', async () => {
  const user = userEvent.setup();
  const finish = delaySubmission();
  setupValid();
  const submit = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Create product',
  });
  await user.click(screen.getByLabelText('Show details: Coffee'));
  const remove = screen.getByLabelText('Remove Red');
  await user.click(screen.getByLabelText('Edit attributes for Coffee'));
  await user.click(screen.getByRole('combobox', { name: 'Color' }));
  await user.click(screen.getByRole('option', { name: 'Blue' }));
  const apply = screen.getByRole('button', { name: 'Apply changes' });
  if (!submit.form) throw Error('Missing creation form');
  fireEvent.submit(submit.form);
  await waitFor(() => expect(apply).toBeDisabled());
  await user.click(apply);
  expect(remove).toBeInTheDocument();
  await act(async () => finish());
  await waitFor(() => expect(apply).toBeEnabled());
  await user.click(apply);
  expect(screen.getByLabelText('Remove Blue')).toBeVisible();
  expect(remove).not.toBeInTheDocument();
});

it('clears duplicate errors on both rows and returns to a collapsed error', async () => {
  const user = userEvent.setup();
  setup();
  const first = screen.getByLabelText('SKU for variant 1');
  const second = screen.getByLabelText('SKU for variant 2');
  await pasteValue(user, second, 'COFFEE-1');
  await user.click(screen.getByRole('button', { name: 'Create product' }));
  await waitFor(() => expect(first).toHaveFocus());
  const duplicate = 'SKU must be unique across variants';
  expect(first).toHaveAccessibleDescription(duplicate);
  expect(second).toHaveAccessibleDescription(duplicate);
  validateConfiguration.mockClear();
  await user.type(second, '2');
  expect(validateConfiguration).not.toHaveBeenCalled();
  expect(screen.queryByText(duplicate)).not.toBeInTheDocument();
  expect(
    screen.getByLabelText('Barcode for variant 2')
  ).toHaveAccessibleDescription('Barcode is required');
  await user.click(screen.getByLabelText('Hide details: Coffee'));
  await user.click(
    screen.getByRole('button', { name: 'Go to first variant error' })
  );
  await waitFor(() =>
    expect(screen.getByLabelText('Add attributes for Coffee')).toHaveFocus()
  );
});

it('opens only rows with hidden errors on submission and preserves already-open rows', async () => {
  const user = userEvent.setup();
  setup();
  const toggle = screen.getByRole('button', {
    name: /^(Show|Hide) details: Coffee$/,
  });
  const visibleErrorsToggle = screen.getByRole('button', {
    name: /^(Show|Hide) details: Tea$/,
  });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(visibleErrorsToggle).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByLabelText('Variant name for variant 1')).toHaveValue(
    'Coffee'
  );
  await user.clear(screen.getByLabelText('Variant name for variant 2'));

  await user.click(screen.getByText('Create product', { selector: 'button' }));

  expect(
    await screen.findByText('Product variant name is required')
  ).toBeVisible();
  expect(screen.getByText('Select at least one attribute value')).toBeVisible();
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('SKU is required')).toBeVisible();
  expect(screen.getByText('Barcode is required')).toBeVisible();
  expect(visibleErrorsToggle).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
    'Preserved description'
  );

  await user.click(visibleErrorsToggle);
  await user.click(screen.getByText('Create product', { selector: 'button' }));
  expect(visibleErrorsToggle).toHaveAttribute('aria-expanded', 'true');
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
});

const { setup: setupDuplicates } = prepareStoreSetup({
  component: () => <VariantTableFixture scenario="duplicates" />,
});
const { setup: setupStrict } = prepareStoreSetup({
  component: () => (
    <StrictMode>
      <VariantTableFixture scenario="duplicates" />
    </StrictMode>
  ),
});

it.each([
  ['normal rendering', setupDuplicates],
  ['Strict Mode', setupStrict],
] as const)('shows duplicate attribute errors for collapsed rows in %s', async (_, setupTable) => {
  vi.mocked(createProductGroup).mockReset();
  vi.mocked(createProductGroup).mockResolvedValue({
    ok: false,
    error: { status: 500, message: 'Try again' },
  });
  const user = userEvent.setup();
  setupTable();
  const coffeeToggle = screen.getByLabelText('Show details: Coffee');
  const teaToggle = screen.getByLabelText('Show details: Tea');
  expect(coffeeToggle).toHaveAttribute('aria-expanded', 'false');
  expect(teaToggle).toHaveAttribute('aria-expanded', 'false');
  validateConfiguration.mockClear();
  await user.click(screen.getByText('Create product', { selector: 'button' }));
  await waitFor(() => {
    expect(coffeeToggle).toHaveAttribute('aria-expanded', 'true');
    expect(teaToggle).toHaveAttribute('aria-expanded', 'true');
  });
  expect(
    await screen.findAllByText(
      'Attribute values must be unique across variants'
    )
  ).toHaveLength(2);
  expect(createProductGroup).not.toHaveBeenCalled();
  validateConfiguration.mockClear();
  await user.click(screen.getByText('Create product', { selector: 'button' }));
  expect(
    screen.getAllByText('Attribute values must be unique across variants')
  ).toHaveLength(2);
  expect(createProductGroup).not.toHaveBeenCalled();
  await user.click(coffeeToggle);
  await user.click(coffeeToggle);
  expect(
    screen.getAllByText('Attribute values must be unique across variants')
  ).toHaveLength(2);
  await user.click(
    screen.getByRole('button', { name: 'Edit attributes for Coffee' })
  );
  await user.click(screen.getByRole('combobox', { name: 'Color' }));
  await user.click(screen.getByRole('option', { name: 'Red' }));
  validateConfiguration.mockClear();
  await user.click(screen.getByRole('button', { name: 'Apply changes' }));
  expect(validateConfiguration).not.toHaveBeenCalled();
  expect(
    screen.getAllByText('Attribute values must be unique across variants')
  ).toHaveLength(2);
  await user.click(coffeeToggle);
  await user.click(teaToggle);
  validateConfiguration.mockClear();
  await user.click(screen.getByText('Create product', { selector: 'button' }));
  await waitFor(() => expect(createProductGroup).toHaveBeenCalledTimes(1));
  expect(createProductGroup).toHaveBeenCalledWith(
    expect.objectContaining({
      productVariants: [
        expect.objectContaining({ attributeValueIds: [2] }),
        expect.objectContaining({ attributeValueIds: [1] }),
      ],
    })
  );
  await user.click(coffeeToggle);
  await user.click(teaToggle);
  expect(
    screen.queryByText('Attribute values must be unique across variants')
  ).not.toBeInTheDocument();
});

it('retries immediately after correcting a deferred duplicate following a server failure', async () => {
  const create = vi.mocked(createProductGroup);
  create.mockReset();
  create.mockResolvedValue({
    ok: false,
    error: { status: 500, message: 'Try again' },
  });
  const user = userEvent.setup();
  setupValid();
  const submit = screen.getByText('Create product', { selector: 'button' });
  fireEvent.click(submit);
  await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByLabelText('Show details: Coffee'));

  const applyColor = async (name: string) => {
    fireEvent.click(screen.getByLabelText('Edit attributes for Coffee'));
    await user.click(screen.getByRole('combobox', { name: 'Color' }));
    await user.click(screen.getByRole('option', { name }));
    fireEvent.click(screen.getByText('Apply changes', { selector: 'button' }));
  };
  const duplicate = 'Attribute values must be unique across variants';
  validateConfiguration.mockClear();
  await applyColor('Blue');
  expect(screen.queryByText(duplicate)).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('SKU for variant 2'), {
    target: { value: 'TEA-1X' },
  });
  expect(screen.getAllByText(duplicate)).toHaveLength(2);
  await applyColor('Red');
  expect(validateConfiguration).not.toHaveBeenCalled();
  expect(screen.getAllByText(duplicate)).toHaveLength(2);

  await user.click(submit);
  await waitFor(() => expect(create).toHaveBeenCalledTimes(2));
  expect(screen.queryByText(duplicate)).not.toBeInTheDocument();
  expect(create).toHaveBeenLastCalledWith(
    expect.objectContaining({
      productVariants: [
        expect.objectContaining({ attributeValueIds: [2] }),
        expect.objectContaining({ attributeValueIds: [1], sku: 'TEA-1X' }),
      ],
    })
  );
});

it('keeps both duplicate errors when cancelling an attribute correction', async () => {
  const user = userEvent.setup();
  setupDuplicates();
  await user.click(screen.getByText('Create product', { selector: 'button' }));
  expect(
    await screen.findAllByText(
      'Attribute values must be unique across variants'
    )
  ).toHaveLength(2);
  await user.click(
    screen.getByRole('button', { name: 'Edit attributes for Coffee' })
  );
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(
    screen.getAllByText('Attribute values must be unique across variants')
  ).toHaveLength(2);
});

it('applies attributes before submit and validates duplicates only on submit', async () => {
  const user = userEvent.setup();
  setup();
  const toggle = screen.getByLabelText('Show details: Coffee');
  await user.click(toggle);
  await user.click(screen.getByLabelText('Add attributes for Coffee'));
  await user.click(screen.getByRole('combobox', { name: 'Color' }));
  await user.click(screen.getByRole('option', { name: 'Blue' }));
  validateConfiguration.mockClear();
  await user.click(screen.getByRole('button', { name: 'Apply changes' }));
  expect(validateConfiguration).not.toHaveBeenCalled();
  await user.click(toggle);
  await user.click(screen.getByText('Create product', { selector: 'button' }));
  expect(
    await screen.findAllByText(
      'Attribute values must be unique across variants'
    )
  ).toHaveLength(2);
});

it('discards dialog changes on cancel without validating the product', async () => {
  const user = userEvent.setup();
  setup();
  await user.click(screen.getByLabelText('Show details: Tea'));
  await user.click(
    screen.getByRole('button', { name: 'Edit attributes for Tea' })
  );
  await user.click(screen.getByRole('combobox', { name: 'Color' }));
  validateConfiguration.mockClear();
  await user.click(screen.getByRole('option', { name: 'Red' }));
  await user.click(screen.getByRole('button', { name: 'Cancel' }));

  expect(screen.getByRole('button', { name: 'Remove Blue' })).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Remove Red' })
  ).not.toBeInTheDocument();
  expect(validateConfiguration).not.toHaveBeenCalled();
  expect(screen.queryByText('SKU is required')).not.toBeInTheDocument();

  await user.click(
    screen.getByRole('button', { name: 'Edit attributes for Tea' })
  );
  const dialog = screen.getByRole('dialog', { name: 'Edit attributes' });
  expect(within(dialog).getByRole('combobox', { name: 'Color' })).toHaveValue(
    'Blue'
  );
});

it('applies attribute drafts without running validation, including after a failed submission', async () => {
  const user = userEvent.setup();
  setup();
  await user.click(screen.getByText('Create product', { selector: 'button' }));
  expect(await screen.findByText('SKU is required')).toBeVisible();
  expect(screen.getByText('Select at least one attribute value')).toBeVisible();

  await user.click(
    screen.getByRole('button', { name: 'Add attributes for Coffee' })
  );
  await user.click(screen.getByRole('combobox', { name: 'Color' }));
  await user.click(screen.getByRole('option', { name: 'Blue' }));
  validateConfiguration.mockClear();
  await user.click(screen.getByRole('button', { name: 'Apply changes' }));

  expect(screen.getByRole('button', { name: 'Remove Blue' })).toBeVisible();
  expect(validateConfiguration).not.toHaveBeenCalled();
  expect(screen.getByText('SKU is required')).toBeVisible();
  expect(
    screen.queryByText('Attribute values must be unique across variants')
  ).not.toBeInTheDocument();

  // The next ordinary edit flushes both ends of the deferred collision.
  await user.type(screen.getByLabelText('SKU for variant 2'), 'x');
  expect(validateConfiguration).not.toHaveBeenCalled();
  expect(
    screen.getAllByText('Attribute values must be unique across variants')
  ).toHaveLength(2);
  expect(screen.getByText('Barcode is required')).toBeVisible();
  await user.click(
    within(
      screen.getByRole('group', { name: 'Attributes for Coffee' })
    ).getByRole('button', { name: 'Remove Blue' })
  );
  expect(
    screen.queryByText('Attribute values must be unique across variants')
  ).not.toBeInTheDocument();
  expect(screen.getByText('Select at least one attribute value')).toBeVisible();
  expect(validateConfiguration).not.toHaveBeenCalled();
});

it('moves recovery past a corrected required attribute without revalidating other variants', async () => {
  const user = userEvent.setup();
  setup();
  await user.click(screen.getByRole('button', { name: 'Create product' }));
  const required = 'Select at least one attribute value';
  expect(await screen.findByText(required)).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Add attributes for Coffee' })
  );
  await user.click(screen.getByRole('combobox', { name: 'Color' }));
  await user.click(screen.getByRole('option', { name: 'Red' }));
  validateConfiguration.mockClear();
  await user.click(screen.getByRole('button', { name: 'Apply changes' }));

  expect(validateConfiguration).not.toHaveBeenCalled();
  expect(screen.queryByText(required)).not.toBeInTheDocument();
  expect(
    screen.getByRole('group', { name: 'Attributes for Coffee' })
  ).toHaveAttribute('aria-invalid', 'false');
  expect(
    screen.getByText('1 variant needs attention. First error in row 2.')
  ).toBeVisible();
  expect(screen.getByText('SKU is required')).toBeVisible();
  expect(screen.getByText('Barcode is required')).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Go to first variant error' })
  );
  await waitFor(() =>
    expect(screen.getByLabelText('SKU for variant 2')).toHaveFocus()
  );
});

const largeVariants: CreateProductVariantValues[] = Array.from(
  { length: 41 },
  (_, index) => ({
    name: `Coffee ${index + 1}`,
    sku: index === 30 ? '' : `COFFEE-${index + 1}`,
    barcode: index === 30 ? '' : String(100000 + index),
    description: '',
    status: 'DRAFT',
    attributeValueIds: [index + 1],
    unitOfMeasurement: pieceUnit,
  })
);
const largeAttributes: AttributeDropdown[] = [
  {
    ...attributes[0],
    attributeValues: largeVariants.map((_, index) => ({
      id: index + 1,
      name: `Color ${index + 1}`,
      sortOrder: index,
      status: 'ACTIVE',
      createdAt: '2026-10-21T00:00:00Z',
    })),
  },
];
const onCreated = vi.fn();
const TableWithLargeVariants = () => {
  const { form, submitProductForm } = useCreateProductForm({
    onCreated,
    validateConfiguration: validateMultipleProductsConfiguration,
  });
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    form.setFieldValue('name', 'Coffee');
    form.setFieldValue('category', {
      id: 1,
      name: 'Coffee and tea',
      status: 'ACTIVE',
    });
    form.setFieldValue(
      'productVariants',
      largeVariants.map((variant, index) => ({
        ...variant,
        clientId: `slot-${index}`,
      }))
    );
    form.setFieldValue('status', 'ACTIVE');
    setReady(true);
  }, [form]);

  return ready ? (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submitProductForm();
      }}
    >
      <ProductVariantsTable
        productVariantsCreationForm={form}
        generatedAttributes={largeAttributes}
        generationMode="many"
      />
      <button type="submit">Create product</button>
    </form>
  ) : null;
};

const { setup: setupLargeTable } = prepareStoreSetup({
  component: TableWithLargeVariants,
});

const scrollTable = (offset: number) => {
  vi.stubGlobal('scrollY', offset);
  act(() => {
    window.dispatchEvent(new Event('scroll'));
  });
};
describe('virtualized variant rows', () => {
  const observeRow = vi.fn();
  beforeEach(() => {
    vi.stubGlobal('scrollTo', vi.fn());
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(element: Element) {
          if (element.matches('tr[data-index]')) observeRow(element);
        }
        unobserve() {}
        disconnect() {}
      }
    );
    onCreated.mockReset();
    vi.mocked(createProductGroup).mockReset();
    vi.mocked(createProductGroup).mockResolvedValue({
      ok: true,
      data: {
        id: 1,
        name: 'Coffee',
        description: '',
        status: 'ACTIVE',
        createdAt: '2026-10-21T00:00:00Z',
        category: {
          id: 1,
          name: 'Coffee and tea',
          status: 'ACTIVE',
          createdAt: '2026-10-21T00:00:00Z',
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renames a variant without replacing mounted row observers', async () => {
    const user = userEvent.setup();
    setupLargeTable();
    const name = screen.getByLabelText('Variant name for variant 2');
    await user.click(name);
    observeRow.mockClear();
    fireEvent.change(name, { target: { value: 'Renamed' } });
    expect(screen.getByLabelText('Show details: Renamed')).toBeInTheDocument();
    expect(name).toHaveFocus();
    expect(observeRow).not.toHaveBeenCalled();
  });

  it('updates all affected peers when moving between duplicate groups and revalidates on submit', async () => {
    const user = userEvent.setup();
    setupLargeTable();
    const submit = screen.getByRole('button', { name: 'Create product' });
    const sku = (n: number) => screen.getByLabelText(`SKU for variant ${n}`);
    const change = (n: number, value: string) =>
      fireEvent.change(sku(n), { target: { value } });
    const duplicate = 'SKU must be unique across variants';
    change(2, ' COFFEE-1 ');
    change(3, 'COFFEE-1');
    await user.click(submit);
    await waitFor(() => expect(sku(1)).toHaveFocus());
    expect(screen.getAllByText(duplicate)).toHaveLength(3);
    change(3, 'COFFEE-4');
    expect(screen.getAllByText(duplicate)).toHaveLength(4);
    change(2, 'COFFEE-3');
    expect(sku(1)).not.toHaveAttribute('aria-invalid', 'true');
    expect(sku(2)).not.toHaveAttribute('aria-invalid', 'true');
    expect(sku(3)).toHaveAccessibleDescription(duplicate);
    expect(sku(4)).toHaveAccessibleDescription(duplicate);
    change(3, ' COFFEE-3 ');
    expect(sku(2)).toHaveAccessibleDescription(duplicate);
    expect(sku(4)).not.toHaveAttribute('aria-invalid', 'true');
    change(3, ' ');
    expect(sku(3)).toHaveAccessibleDescription('SKU is required');
    expect(screen.queryByText(duplicate)).not.toBeInTheDocument();
    change(3, 'COFFEE-31');
    change(2, 'COFFEE-2');
    await user.click(submit);
    await waitFor(() => expect(sku(31)).toHaveFocus());
    expect(createProductGroup).not.toHaveBeenCalled();
  });

  it('adds and removes an offscreen barcode error without resubmitting', async () => {
    const user = userEvent.setup();
    setupLargeTable();
    await user.click(screen.getByRole('button', { name: 'Create product' }));
    await waitFor(() =>
      expect(screen.getByLabelText('SKU for variant 31')).toHaveFocus()
    );
    expect(
      screen.queryByLabelText('Barcode for variant 21')
    ).not.toBeInTheDocument();
    const barcode = screen.getByLabelText('Barcode for variant 31');
    const duplicate = 'Barcode must be unique across variants';
    await user.type(barcode, '100020');
    expect(barcode).toHaveAccessibleDescription(duplicate);
    await user.click(
      screen.getByRole('button', { name: 'Go to first variant error' })
    );
    await waitFor(() =>
      expect(screen.getByLabelText('Barcode for variant 21')).toHaveFocus()
    );
    expect(
      screen.getByLabelText('Barcode for variant 21')
    ).toHaveAccessibleDescription(duplicate);
    await user.keyboard('7');
    expect(screen.queryByText(duplicate)).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Go to first variant error' })
    );
    await waitFor(() =>
      expect(screen.getByLabelText('SKU for variant 31')).toHaveFocus()
    );
    expect(screen.getByLabelText('Barcode for variant 31')).not.toHaveAttribute(
      'aria-invalid',
      'true'
    );
    expect(createProductGroup).not.toHaveBeenCalled();
  });

  it('preserves focus and edits across scrolling and submits all variants', async () => {
    const user = userEvent.setup();
    setupLargeTable();
    expect(screen.getByRole('table')).toHaveAttribute('aria-rowcount', '42');
    expect(
      screen.queryByLabelText('SKU for variant 21')
    ).not.toBeInTheDocument();

    scrollTable(20 * 73);
    const name = screen.getByLabelText('Variant name for variant 21');
    await user.clear(name);
    await pasteValue(user, name, 'Updated coffee');
    expect(name).toHaveFocus();
    await user.click(screen.getByLabelText('Status for variant 21'));
    await user.click(screen.getByRole('option', { name: 'Active' }));
    await user.click(screen.getByLabelText('Show details: Updated coffee'));
    await pasteValue(
      user,
      screen.getByRole('textbox', { name: 'Description' }),
      'Later row description'
    );
    scrollTable(0);
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveFocus();
    await user.click(screen.getByLabelText('SKU for variant 1'));
    expect(
      screen.queryByLabelText('SKU for variant 21')
    ).not.toBeInTheDocument();
    scrollTable(20 * 73);
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
      'Later row description'
    );
    await user.click(screen.getByLabelText('Hide details: Updated coffee'));
    const sku = screen.getByLabelText('SKU for variant 21');
    await user.clear(sku);
    await pasteValue(user, sku, 'UPDATED-21');
    expect(sku).toHaveFocus();

    scrollTable(0);
    expect(sku).toHaveFocus();
    expect(sku).toHaveValue('UPDATED-21');
    expect(screen.getByLabelText('Variant name for variant 21')).toHaveValue(
      'Updated coffee'
    );
    await user.click(screen.getByLabelText('Show details: Updated coffee'));
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
      'Later row description'
    );
    await user.click(screen.getByLabelText('Hide details: Updated coffee'));
    scrollTable(30 * 73);
    await pasteValue(
      user,
      screen.getByLabelText('SKU for variant 31'),
      'COFFEE-31'
    );
    await pasteValue(
      user,
      screen.getByLabelText('Barcode for variant 31'),
      '100030'
    );
    await user.click(
      screen.getByText('Create product', { selector: 'button' })
    );

    await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
    expect(createProductGroup).toHaveBeenCalledOnce();
    expect(createProductGroup).toHaveBeenCalledWith({
      name: 'Coffee',
      categoryId: 1,
      status: 'ACTIVE',
      productVariants: largeVariants.map(
        (
          {
            description: _description,
            unitOfMeasurement: _unitOfMeasurement,
            ...variant
          },
          index
        ) => ({
          ...variant,
          unitOfMeasurementId: pieceUnit.id,
          ...(index === 20
            ? {
                name: 'Updated coffee',
                sku: 'UPDATED-21',
                status: 'ACTIVE',
                description: 'Later row description',
              }
            : {}),
          ...(index === 30 ? { sku: 'COFFEE-31', barcode: '100030' } : {}),
        })
      ),
    });
  }, 30000);

  it('mounts and focuses the first offscreen invalid variant and reopens only invalid details', async () => {
    const user = userEvent.setup();
    setupLargeTable();
    expect(
      screen.queryByLabelText('SKU for variant 31')
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByText('Create product', { selector: 'button' })
    );
    expect(createProductGroup).not.toHaveBeenCalled();
    const sku = await screen.findByLabelText('SKU for variant 31');
    await waitFor(() => expect(sku).toHaveFocus());
    const barcode = screen.getByLabelText('Barcode for variant 31');
    expect(sku).toHaveAccessibleDescription('SKU is required');
    expect(barcode).toHaveAccessibleDescription('Barcode is required');
    const toggle = screen.getByLabelText('Show details: Coffee 31');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await pasteValue(user, sku, 'COFFEE-31');
    await pasteValue(user, barcode, '100030');
    expect(screen.queryByText('SKU is required')).not.toBeInTheDocument();
    expect(screen.queryByText('Barcode is required')).not.toBeInTheDocument();
    await user.click(toggle);
    const details = screen.getByRole('region', { name: 'Coffee 31' });
    await user.click(
      within(details).getByRole('button', { name: 'Remove Color 31' })
    );
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(
      screen.getByText('Create product', { selector: 'button' })
    );

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const add = screen.getByLabelText('Add attributes for Coffee 31');
    await waitFor(() => expect(add).toHaveFocus());
    const group = screen.getByRole('group', {
      name: 'Attributes for Coffee 31',
    });
    expect(group).toHaveAttribute('aria-invalid', 'true');
    expect(group).toHaveAccessibleDescription(
      'Select at least one attribute value'
    );
    expect(add).toHaveAccessibleDescription(
      'Select at least one attribute value'
    );
    expect(
      screen.getByText('Select at least one attribute value')
    ).toBeVisible();
    expect(screen.getByLabelText('Show details: Coffee 1')).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    expect(createProductGroup).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
  }, 15000);
});
