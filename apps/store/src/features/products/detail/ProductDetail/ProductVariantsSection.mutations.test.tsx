import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  createProductVariants,
  deleteProductVariant,
  updateProductVariant,
} from '@/lib/client/api/products';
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
});
