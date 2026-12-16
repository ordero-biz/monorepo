import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getAttributesDropdown } from '@/lib/client/api/attributes';
import {
  createProductVariants,
  deleteProductVariant,
  updateProductVariant,
} from '@/lib/client/api/products';
import {
  ATTRIBUTE_STATUS,
  ATTRIBUTE_VALUE_STATUS,
} from '@/lib/domain/attributes/constants';
import type { AttributeDropdown } from '@/lib/domain/attributes/types';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductGroupDetails } from '@/lib/domain/products/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { ProductVariantsSection } from './ProductVariantsSection';
import type { ProductVariantsSectionProps } from './types';

const replaceBrowserUrl = window.history.replaceState.bind(window.history);

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  usePathname: () => '/products/42',
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

vi.mock('@/lib/client/api/attributes', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/attributes')>(
    '@/lib/client/api/attributes'
  )),
  getAttributesDropdown: vi.fn(),
}));

vi.mock('@/lib/client/api/products', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/products')>(
    '@/lib/client/api/products'
  )),
  createProductVariants: vi.fn(),
  deleteProductVariant: vi.fn(),
  updateProductVariant: vi.fn(),
}));

const createProductFixture = (
  overrides: Partial<ProductGroupDetails> = {}
): ProductGroupDetails => ({
  id: 42,
  name: 'Classic Cotton Tee',
  description: '280gsm organic cotton',
  status: PRODUCT_STATUS.ACTIVE,
  createdAt: '2026-07-03T07:20:30.291Z',
  category: {
    id: 2,
    name: 'Apparel',
    createdAt: '2026-07-01T07:20:30.291Z',
  },
  productVariants: [
    {
      id: 101,
      name: 'Classic Cotton Tee Navy S',
      description: 'Navy small description',
      status: PRODUCT_STATUS.ACTIVE,
      sku: 'TEE-NVY-S',
      barcode: '5060891240007',
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [],
    },
    {
      id: 102,
      name: 'Classic Cotton Tee Olive M',
      description: 'Olive medium description',
      status: PRODUCT_STATUS.DRAFT,
      sku: 'TEE-OLV-M',
      barcode: '5060891240014',
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [],
    },
  ],
  ...overrides,
});

const { setup } = prepareStoreSetup<ProductVariantsSectionProps>({
  component: ProductVariantsSection,
  props: {
    product: createProductFixture(),
  },
});

describe('ProductVariantsSection mutations', () => {
  let pushStateSpy: ReturnType<typeof vi.spyOn>;
  let replaceStateSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    replaceBrowserUrl(null, '', '/products/42?variant=102');
    pushStateSpy = vi.spyOn(window.history, 'pushState');
    replaceStateSpy = vi.spyOn(window.history, 'replaceState');
    vi.mocked(getAttributesDropdown).mockReset();
    vi.mocked(updateProductVariant).mockReset();
    vi.mocked(createProductVariants).mockReset();
    vi.mocked(deleteProductVariant).mockReset();
  });

  afterEach(() => {
    pushStateSpy.mockRestore();
    replaceStateSpy.mockRestore();
    replaceBrowserUrl(null, '', '/');
  });

  it('keeps Active variants read-only without activate or actions menu buttons', () => {
    replaceBrowserUrl(null, '', '/products/42?variant=101');
    setup();

    expect(
      screen.queryByRole('button', { name: 'Activate' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', {
        name: 'Actions for Classic Cotton Tee Navy S',
      })
    ).not.toBeInTheDocument();
  });

  it('allows inline partial updates for Draft variants and closes without PATCH on no-op', async () => {
    const user = userEvent.setup();
    vi.mocked(updateProductVariant).mockResolvedValue({
      ok: true,
      data: {
        id: 102,
        name: 'Classic Cotton Tee Olive M Updated',
        description: 'Olive medium description',
        status: PRODUCT_STATUS.DRAFT,
        sku: 'TEE-OLV-M',
        barcode: '5060891240014',
        createdAt: '2026-07-03T07:20:30.291Z',
        productVariantAttributeValues: [],
      },
    });

    setup();

    await user.click(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Olive M',
      })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Edit variant' })
    );
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(updateProductVariant).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Olive M',
      })
    ).toHaveFocus();

    await user.click(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Olive M',
      })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Edit variant' })
    );
    const nameInput = screen.getByLabelText(/Variant name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Classic Cotton Tee Olive M Updated');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(updateProductVariant).toHaveBeenCalledWith({
        name: 'Classic Cotton Tee Olive M Updated',
        productVariantId: 102,
      });
    });

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Actions for Classic Cotton Tee Olive M',
        })
      ).toBeVisible();
    });
  });

  it('maps backend field errors into the inline variant editor on failure', async () => {
    const user = userEvent.setup();
    vi.mocked(updateProductVariant).mockResolvedValue({
      ok: false,
      error: {
        status: 422,
        message: 'Validation failed',
        fieldErrors: {
          sku: 'SKU already exists',
        },
      },
    });

    setup();

    await user.click(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Olive M',
      })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Edit variant' })
    );
    const skuInput = screen.getByLabelText(/SKU/i);
    await user.clear(skuInput);
    await user.type(skuInput, 'DUP-SKU');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('SKU already exists')).toBeVisible();
  });

  it('disables Activate when the parent product is Draft and activates when parent is Active', async () => {
    const user = userEvent.setup();
    vi.mocked(updateProductVariant).mockResolvedValue({
      ok: true,
      data: {
        id: 102,
        name: 'Classic Cotton Tee Olive M',
        description: 'Olive medium description',
        status: PRODUCT_STATUS.ACTIVE,
        sku: 'TEE-OLV-M',
        barcode: '5060891240014',
        createdAt: '2026-07-03T07:20:30.291Z',
        productVariantAttributeValues: [],
      },
    });

    const { renderResult } = setup({
      product: createProductFixture({ status: PRODUCT_STATUS.DRAFT }),
    });

    expect(screen.getByRole('button', { name: 'Activate' })).toBeDisabled();

    renderResult.rerender({
      product: createProductFixture({ status: PRODUCT_STATUS.ACTIVE }),
    });

    await user.click(screen.getByRole('button', { name: 'Activate' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Activate variant',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Activate' }));

    await waitFor(() => {
      expect(updateProductVariant).toHaveBeenCalledWith({
        productVariantId: 102,
        status: PRODUCT_STATUS.ACTIVE,
      });
    });
  });

  it('keeps the activation dialog open and reports an error when activation response is not Active', async () => {
    const user = userEvent.setup();
    vi.mocked(updateProductVariant).mockResolvedValue({
      ok: true,
      data: {
        id: 102,
        name: 'Classic Cotton Tee Olive M',
        description: 'Olive medium description',
        status: PRODUCT_STATUS.DRAFT,
        sku: 'TEE-OLV-M',
        barcode: '5060891240014',
        createdAt: '2026-07-03T07:20:30.291Z',
        productVariantAttributeValues: [],
      },
    });

    const { queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(screen.getByRole('button', { name: 'Activate' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Activate variant',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Activate' }));

    expect(
      await screen.findByText(
        'Activation could not be confirmed. Check the variant status and try again.'
      )
    ).toBeVisible();
    expect(dialog).toBeVisible();
    expect(invalidateQueriesSpy).not.toHaveBeenCalled();
  });

  it('deletes a Draft variant after confirmation and clears ?variant selection', async () => {
    const user = userEvent.setup();
    vi.mocked(deleteProductVariant).mockResolvedValue({
      ok: true,
      data: undefined,
    });

    setup();

    await user.click(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Olive M',
      })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete variant' })
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Delete variant',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(deleteProductVariant).toHaveBeenCalledWith(102);
    });
    await waitFor(() => {
      expect(replaceStateSpy).toHaveBeenCalledWith(null, '', '/products/42');
    });
  });

  it('creates a new Draft variant from Add variant and selects it', async () => {
    const user = userEvent.setup();
    vi.mocked(createProductVariants).mockResolvedValue({
      ok: true,
      data: [
        {
          id: 205,
          sku: 'TEE-BLK-L',
          barcode: '5060891240099',
          productVariantAttributeValues: [],
        },
      ],
    });

    setup();

    await user.click(screen.getByRole('button', { name: 'Add variant' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add variant' });

    await user.type(within(dialog).getByLabelText(/Variant name/i), 'Black L');
    await user.type(within(dialog).getByLabelText(/SKU/i), 'TEE-BLK-L');
    await user.type(within(dialog).getByLabelText(/Barcode/i), '5060891240099');
    await user.click(
      within(dialog).getByRole('button', { name: 'Create variant' })
    );

    await waitFor(() => {
      expect(createProductVariants).toHaveBeenCalledWith({
        productGroupId: 42,
        variants: [
          {
            barcode: '5060891240099',
            name: 'Black L',
            sku: 'TEE-BLK-L',
            status: PRODUCT_STATUS.DRAFT,
          },
        ],
      });
    });

    await waitFor(() => {
      expect(replaceStateSpy).toHaveBeenCalledWith(
        null,
        '',
        '/products/42?variant=205'
      );
    });
  });

  it('exits edit mode cleanly when switching variants without re-entering edit mode on return', async () => {
    const user = userEvent.setup();
    const secondDraftProduct = createProductFixture({
      productVariants: [
        {
          id: 101,
          name: 'Classic Cotton Tee Navy S',
          description: 'Navy small description',
          status: PRODUCT_STATUS.DRAFT,
          sku: 'TEE-NVY-S',
          barcode: '5060891240007',
          createdAt: '2026-07-03T07:20:30.291Z',
          productVariantAttributeValues: [],
        },
        {
          id: 102,
          name: 'Classic Cotton Tee Olive M',
          description: 'Olive medium description',
          status: PRODUCT_STATUS.DRAFT,
          sku: 'TEE-OLV-M',
          barcode: '5060891240014',
          createdAt: '2026-07-03T07:20:30.291Z',
          productVariantAttributeValues: [],
        },
      ],
    });
    const { renderResult } = setup({ product: secondDraftProduct });

    await user.click(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Olive M',
      })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Edit variant' })
    );
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeVisible();

    replaceBrowserUrl(null, '', '/products/42?variant=101');
    renderResult.rerender({ product: secondDraftProduct });

    expect(
      screen.queryByRole('button', { name: 'Save changes' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Navy S',
      })
    ).not.toHaveFocus();

    replaceBrowserUrl(null, '', '/products/42?variant=102');
    renderResult.rerender({ product: secondDraftProduct });

    expect(
      screen.queryByRole('button', { name: 'Save changes' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Olive M',
      })
    ).toBeVisible();
  });

  it('clears active filters when creating a new Draft variant so it is not hidden', async () => {
    const user = userEvent.setup();
    vi.mocked(createProductVariants).mockResolvedValue({
      ok: true,
      data: [
        {
          id: 205,
          sku: 'TEE-BLK-L',
          barcode: '5060891240099',
          productVariantAttributeValues: [],
        },
      ],
    });

    setup();

    await user.click(screen.getByRole('button', { name: 'Active (1)' }));
    await user.type(screen.getByLabelText('Search variants'), 'Navy');

    await user.click(screen.getByRole('button', { name: 'Add variant' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add variant' });

    await user.type(within(dialog).getByLabelText(/Variant name/i), 'Black L');
    await user.type(within(dialog).getByLabelText(/SKU/i), 'TEE-BLK-L');
    await user.type(within(dialog).getByLabelText(/Barcode/i), '5060891240099');
    await user.click(
      within(dialog).getByRole('button', { name: 'Create variant' })
    );

    await waitFor(() => {
      expect(replaceStateSpy).toHaveBeenCalledWith(
        null,
        '',
        '/products/42?variant=205'
      );
    });
    expect(screen.getByLabelText('Search variants')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'All (2)' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('blocks dismissing the create variant dialog via Escape while submission is pending', async () => {
    const user = userEvent.setup();
    let resolveCreate:
      | ((value: Awaited<ReturnType<typeof createProductVariants>>) => void)
      | undefined;
    vi.mocked(createProductVariants).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCreate = resolve;
        })
    );

    setup();

    await user.click(screen.getByRole('button', { name: 'Add variant' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add variant' });

    await user.type(within(dialog).getByLabelText(/Variant name/i), 'Black L');
    await user.type(within(dialog).getByLabelText(/SKU/i), 'TEE-BLK-L');
    await user.type(within(dialog).getByLabelText(/Barcode/i), '5060891240099');
    await user.click(
      within(dialog).getByRole('button', { name: 'Create variant' })
    );

    await waitFor(() => {
      expect(
        within(dialog).getByRole('button', { name: 'Creating...' })
      ).toBeDisabled();
    });

    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Add variant' })).toBeVisible();
    expect(within(dialog).getByLabelText(/Variant name/i)).toHaveValue(
      'Black L'
    );

    resolveCreate?.({
      ok: true,
      data: [
        {
          id: 205,
          sku: 'TEE-BLK-L',
          barcode: '5060891240099',
          productVariantAttributeValues: [],
        },
      ],
    });

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Add variant' })
      ).not.toBeInTheDocument();
    });
  });

  it('does not revert remotely updated untouched fields when saving an edited draft variant', async () => {
    const user = userEvent.setup();
    const initialProduct = createProductFixture();
    const [activeVariant, draftVariant] = initialProduct.productVariants ?? [];
    if (!activeVariant || !draftVariant) {
      throw new Error('Expected initial product variants');
    }

    vi.mocked(updateProductVariant).mockResolvedValue({
      ok: true,
      data: {
        ...draftVariant,
        name: 'Classic Cotton Tee Forest M',
        sku: 'TEE-OLV-M-V2',
      },
    });

    const { renderResult } = setup({ product: initialProduct });

    await user.click(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Olive M',
      })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Edit variant' })
    );

    const nameInput = screen.getByLabelText(/Variant name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Classic Cotton Tee Forest M');

    renderResult.rerender({
      product: createProductFixture({
        productVariants: [
          activeVariant,
          {
            ...draftVariant,
            sku: 'TEE-OLV-M-V2',
          },
        ],
      }),
    });

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(updateProductVariant).toHaveBeenCalledWith({
        name: 'Classic Cotton Tee Forest M',
        productVariantId: 102,
      });
    });
  });

  it.each([
    'unmounting',
    'navigating away before unmounting',
  ])('does not replace the URL after %s while a variant deletion is pending', async (transition) => {
    const user = userEvent.setup();
    let resolveDelete:
      | ((value: Awaited<ReturnType<typeof deleteProductVariant>>) => void)
      | undefined;
    vi.mocked(deleteProductVariant).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDelete = resolve;
        })
    );

    const { renderResult } = setup();

    await user.click(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Olive M',
      })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete variant' })
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Delete variant',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    if (transition === 'unmounting') {
      renderResult.unmount();
    } else {
      replaceBrowserUrl(null, '', '/products/43?variant=103');
    }

    await act(async () => {
      resolveDelete?.({
        ok: true,
        data: undefined,
      });
    });

    expect(replaceStateSpy).not.toHaveBeenCalled();
    expect(pushStateSpy).not.toHaveBeenCalled();
  });

  it('lazy-loads attributes dropdown, edits variant attributes, and submits updated attributeValueIds', async () => {
    const user = userEvent.setup();
    const colorDropdown: AttributeDropdown = {
      id: 10,
      name: 'Color',
      sortOrder: 1,
      status: ATTRIBUTE_STATUS.ACTIVE,
      createdAt: '2026-07-01T07:20:30.291Z',
      attributeValues: [
        {
          id: 21,
          name: 'Olive',
          sortOrder: 1,
          status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
          createdAt: '2026-07-01T07:20:30.291Z',
        },
        {
          id: 22,
          name: 'Forest',
          sortOrder: 2,
          status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      ],
    };
    vi.mocked(getAttributesDropdown).mockResolvedValue({
      ok: true,
      data: [colorDropdown],
    });
    vi.mocked(updateProductVariant).mockResolvedValue({
      ok: true,
      data: {
        id: 102,
        name: 'Classic Cotton Tee Olive M',
        description: 'Olive medium description',
        status: PRODUCT_STATUS.DRAFT,
        sku: 'TEE-OLV-M',
        barcode: '5060891240014',
        createdAt: '2026-07-03T07:20:30.291Z',
        productVariantAttributeValues: [],
      },
    });

    const baseProduct = createProductFixture();
    const [activeVariant, draftVariant] = baseProduct.productVariants ?? [];
    if (!activeVariant || !draftVariant) {
      throw new Error('Expected initial product variants');
    }

    setup({
      product: createProductFixture({
        productVariants: [
          activeVariant,
          {
            ...draftVariant,
            productVariantAttributeValues: [
              {
                id: 1,
                attribute: {
                  id: 10,
                  name: 'Color',
                  sortOrder: 1,
                  createdAt: '2026-07-01T07:20:30.291Z',
                },
                attributeValue: {
                  id: 21,
                  name: 'Olive',
                  sortOrder: 1,
                  createdAt: '2026-07-01T07:20:30.291Z',
                },
              },
            ],
          },
        ],
      }),
    });

    await user.click(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Olive M',
      })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Edit variant' })
    );

    expect(getAttributesDropdown).not.toHaveBeenCalled();
    expect(screen.getByText('Olive')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Edit attributes' }));
    const attributesDialog = await screen.findByRole('dialog', {
      name: 'Edit attributes',
    });
    await waitFor(() => expect(getAttributesDropdown).toHaveBeenCalledTimes(1));

    const colorCombobox = within(attributesDialog).getByRole('combobox', {
      name: 'Color',
    });
    await user.click(colorCombobox);
    await user.click(await screen.findByRole('option', { name: 'Forest' }));
    await user.click(
      within(attributesDialog).getByRole('button', { name: 'Apply changes' })
    );

    expect(screen.getByText('Forest')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(updateProductVariant).toHaveBeenCalledWith({
        attributeValueIds: [22],
        productVariantId: 102,
      });
    });
  });

  it('validates create variant fields, shows backend errors, and resets form and attributes on cancel', async () => {
    const user = userEvent.setup();
    const colorDropdown: AttributeDropdown = {
      id: 10,
      name: 'Color',
      sortOrder: 1,
      status: ATTRIBUTE_STATUS.ACTIVE,
      createdAt: '2026-07-01T07:20:30.291Z',
      attributeValues: [
        {
          id: 21,
          name: 'Black',
          sortOrder: 1,
          status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      ],
    };
    vi.mocked(getAttributesDropdown).mockResolvedValue({
      ok: true,
      data: [colorDropdown],
    });
    vi.mocked(createProductVariants)
      .mockResolvedValueOnce({
        ok: false,
        error: {
          status: 422,
          message: 'Validation failed',
          fieldErrors: {
            '[0].sku': 'SKU already exists',
          },
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: [
          {
            id: 206,
            sku: 'TEE-BLK-XL',
            barcode: '5060891240105',
            productVariantAttributeValues: [],
          },
        ],
      });

    setup();

    await user.click(screen.getByRole('button', { name: 'Add variant' }));
    let dialog = await screen.findByRole('dialog', { name: 'Add variant' });

    await user.click(
      within(dialog).getByRole('button', { name: 'Create variant' })
    );
    expect(
      await within(dialog).findByText('Product variant name is required')
    ).toBeVisible();
    expect(await within(dialog).findByText('SKU is required')).toBeVisible();
    expect(
      await within(dialog).findByText('Barcode is required')
    ).toBeVisible();
    expect(createProductVariants).not.toHaveBeenCalled();

    await user.click(
      within(dialog).getByRole('button', { name: 'Add attributes' })
    );
    const attributesDialog = await screen.findByRole('dialog', {
      name: 'Edit attributes',
    });
    await user.click(await screen.findByRole('option', { name: /^Color\b/ }));
    const colorInput = within(attributesDialog).getByRole('combobox', {
      name: 'Color',
    });
    await user.click(colorInput);
    await user.click(await screen.findByRole('option', { name: 'Black' }));
    await user.click(
      within(attributesDialog).getByRole('button', { name: 'Apply changes' })
    );
    expect(within(dialog).getByText('Black')).toBeVisible();

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Add variant' })
      ).not.toBeInTheDocument()
    );

    await user.click(screen.getByRole('button', { name: 'Add variant' }));
    dialog = await screen.findByRole('dialog', { name: 'Add variant' });
    expect(
      within(dialog).getByText('No attributes assigned yet')
    ).toBeVisible();

    await user.type(within(dialog).getByLabelText(/Variant name/i), 'Black XL');
    await user.type(within(dialog).getByLabelText(/SKU/i), 'DUP-SKU');
    await user.type(within(dialog).getByLabelText(/Barcode/i), '5060891240105');
    await user.click(
      within(dialog).getByRole('button', { name: 'Create variant' })
    );

    expect(await within(dialog).findByText('SKU already exists')).toBeVisible();
    expect(dialog).toBeVisible();

    await user.click(
      within(dialog).getByRole('button', { name: 'Add attributes' })
    );
    const secondAttributesDialog = await screen.findByRole('dialog', {
      name: 'Edit attributes',
    });
    await user.click(await screen.findByRole('option', { name: /^Color\b/ }));
    const secondColorInput = within(secondAttributesDialog).getByRole(
      'combobox',
      { name: 'Color' }
    );
    await user.click(secondColorInput);
    await user.click(await screen.findByRole('option', { name: 'Black' }));
    await user.click(
      within(secondAttributesDialog).getByRole('button', {
        name: 'Apply changes',
      })
    );

    const skuInput = within(dialog).getByLabelText(/SKU/i);
    await user.clear(skuInput);
    await user.type(skuInput, 'TEE-BLK-XL');
    await user.click(
      within(dialog).getByRole('button', { name: 'Create variant' })
    );

    await waitFor(() => {
      expect(createProductVariants).toHaveBeenLastCalledWith({
        productGroupId: 42,
        variants: [
          {
            attributeValueIds: [21],
            barcode: '5060891240105',
            name: 'Black XL',
            sku: 'TEE-BLK-XL',
            status: PRODUCT_STATUS.DRAFT,
          },
        ],
      });
    });
  });

  it('blocks dismissing delete dialog while pending and keeps it open on API failure', async () => {
    const user = userEvent.setup();
    let resolveDelete:
      | ((value: Awaited<ReturnType<typeof deleteProductVariant>>) => void)
      | undefined;
    vi.mocked(deleteProductVariant).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDelete = resolve;
        })
    );

    const { queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(
      screen.getByRole('button', {
        name: 'Actions for Classic Cotton Tee Olive M',
      })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete variant' })
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Delete variant',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(
        within(dialog).getByRole('button', { name: 'Deleting...' })
      ).toBeDisabled();
    });
    expect(
      within(dialog).getByRole('button', { name: 'Cancel' })
    ).toBeDisabled();

    await user.keyboard('{Escape}');
    expect(dialog).toBeVisible();

    await act(async () => {
      resolveDelete?.({
        ok: false,
        error: {
          status: 409,
          message: 'Variant cannot be deleted right now.',
        },
      });
    });

    expect(
      await screen.findByText('Variant cannot be deleted right now.')
    ).toBeVisible();
    expect(dialog).toBeVisible();
    expect(invalidateQueriesSpy).not.toHaveBeenCalled();
    expect(replaceStateSpy).not.toHaveBeenCalled();
  });

  it('blocks dismissing activate dialog while pending and keeps it open on API failure', async () => {
    const user = userEvent.setup();
    let resolveActivate:
      | ((value: Awaited<ReturnType<typeof updateProductVariant>>) => void)
      | undefined;
    vi.mocked(updateProductVariant).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveActivate = resolve;
        })
    );

    const { queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(screen.getByRole('button', { name: 'Activate' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Activate variant',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Activate' }));

    await waitFor(() => {
      expect(
        within(dialog).getByRole('button', { name: 'Activating...' })
      ).toBeDisabled();
    });
    expect(
      within(dialog).getByRole('button', { name: 'Cancel' })
    ).toBeDisabled();

    await user.keyboard('{Escape}');
    expect(dialog).toBeVisible();

    await act(async () => {
      resolveActivate?.({
        ok: false,
        error: {
          status: 409,
          message: 'Variant activation failed.',
        },
      });
    });

    expect(await screen.findByText('Variant activation failed.')).toBeVisible();
    expect(dialog).toBeVisible();
    expect(invalidateQueriesSpy).not.toHaveBeenCalled();
  });
});
