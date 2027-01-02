import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  deleteProductGroup,
  getProductGroup,
  updateProductGroup,
} from '@/lib/client/api/products';
import { clientRoutes } from '@/lib/client/routes';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductGroupDetails } from '@/lib/domain/products/types';
import {
  productGroupsQueryKeys,
  productVariantsQueryKeys,
} from '@/lib/query/products/productsQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { ProductDetail } from './ProductDetail';
import type { ProductDetailProps } from './types';

const routerMocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  usePathname: () => '/products/42',
  useRouter: () => ({
    push: routerMocks.push,
    replace: routerMocks.replace,
  }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/client/api/products', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/products')>(
    '@/lib/client/api/products'
  )),
  deleteProductGroup: vi.fn(),
  getProductGroup: vi.fn(),
  updateProductGroup: vi.fn(),
}));

vi.mock('../../shared/ProductCategoryCombobox', () => ({
  ProductCategoryCombobox: ({
    errorText,
    label,
    value,
  }: {
    errorText?: string;
    label?: string;
    value: { id: number; name: string } | null;
  }) => (
    <div>
      <span>{label}</span>
      <span>{value?.name ?? 'No category'}</span>
      {errorText ? <span role="alert">{errorText}</span> : null}
    </div>
  ),
}));

const deleteProductGroupMock = vi.mocked(deleteProductGroup);
const getProductGroupMock = vi.mocked(getProductGroup);
const updateProductGroupMock = vi.mocked(updateProductGroup);

const createProductGroupFixture = (
  overrides: Partial<ProductGroupDetails> = {}
): ProductGroupDetails => ({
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
  ],
  ...overrides,
});

const { setup } = prepareStoreSetup<ProductDetailProps>({
  component: ProductDetail,
  props: {
    productId: '42',
  },
});

describe('ProductDetail', () => {
  beforeEach(() => {
    deleteProductGroupMock.mockReset();
    getProductGroupMock.mockReset();
    updateProductGroupMock.mockReset();
    routerMocks.push.mockReset();
    routerMocks.replace.mockReset();
    window.history.replaceState(null, '', '/products/42');
  });

  it('renders a loading state while fetching the product', () => {
    getProductGroupMock.mockReturnValue(new Promise(() => {}));

    setup();

    expect(screen.getByText('Loading product...')).toBeVisible();
  });

  it('renders an error state and retries loading the product', async () => {
    const productGroup = createProductGroupFixture();

    getProductGroupMock
      .mockResolvedValueOnce({
        ok: false,
        error: {
          status: 500,
          message: 'Could not load product.',
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: productGroup,
      });

    const user = userEvent.setup();
    setup();

    expect(
      await screen.findByText("We couldn't load this product right now.")
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByRole('heading', { name: 'Classic Cotton Tee' })
    ).toBeVisible();
    expect(getProductGroupMock).toHaveBeenCalledTimes(2);
  });

  it('renders Draft product details with Draft explanation and allows inline partial updates', async () => {
    const draftGroup = createProductGroupFixture();
    const updatedGroup = createProductGroupFixture({
      name: 'Heavyweight Cotton Tee',
      description: '',
    });

    getProductGroupMock
      .mockResolvedValueOnce({
        ok: true,
        data: draftGroup,
      })
      .mockResolvedValueOnce({
        ok: true,
        data: updatedGroup,
      });

    updateProductGroupMock.mockResolvedValue({
      ok: true,
      data: updatedGroup,
    });

    const user = userEvent.setup();
    const { queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    expect(
      await screen.findByRole('heading', { name: 'Classic Cotton Tee' })
    ).toBeVisible();
    const productDetailsSection = screen.getByRole('region', {
      name: 'Product details',
    });
    expect(within(productDetailsSection).getByText('Draft')).toBeVisible();
    expect(
      screen.getByText(/This product cannot be supplied or sold/i)
    ).toBeVisible();
    expect(
      within(productDetailsSection).getByRole('button', { name: 'Activate' })
    ).toBeVisible();

    await user.click(
      within(productDetailsSection).getByRole('button', { name: 'Edit' })
    );

    const nameInput = screen.getByLabelText(/Product name/i);
    await waitFor(() => {
      expect(nameInput).toHaveFocus();
    });

    await user.clear(nameInput);
    await user.type(nameInput, 'Heavyweight Cotton Tee');

    const descriptionInput = screen.getByLabelText(/Description/i);
    await user.clear(descriptionInput);

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(updateProductGroupMock).toHaveBeenCalledWith({
        productGroupId: 42,
        name: 'Heavyweight Cotton Tee',
        description: null,
      });
    });

    expect(
      await screen.findByRole('heading', { name: 'Heavyweight Cotton Tee' })
    ).toBeVisible();
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productGroupsQueryKeys.detail('42'),
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productGroupsQueryKeys.list,
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productVariantsQueryKeys.list,
    });
  });

  it('maps backend categoryId and name field errors into the inline editor on submit failure', async () => {
    getProductGroupMock.mockResolvedValue({
      ok: true,
      data: createProductGroupFixture(),
    });
    updateProductGroupMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          categoryId: { code: 'CATEGORY_INVALID' },
          name: { code: 'PRODUCT_NAME_MUST_NOT_BE_BLANK' },
        },
      },
    });

    const user = userEvent.setup();
    setup();

    const productDetailsSection = await screen.findByRole('region', {
      name: 'Product details',
    });
    await user.click(
      within(productDetailsSection).getByRole('button', { name: 'Edit' })
    );

    const nameInput = screen.getByLabelText(/Product name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Duplicate Tee');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByText('This field needs attention.')
    ).toBeVisible();
    expect(screen.getByText('Product name is required')).toBeVisible();
    expect(
      screen.queryByRole('dialog', { name: 'Bad Request' })
    ).not.toBeInTheDocument();
  });

  it('closes the inline editor without sending a PATCH when no fields changed and restores focus', async () => {
    getProductGroupMock.mockResolvedValue({
      ok: true,
      data: createProductGroupFixture(),
    });

    const user = userEvent.setup();
    setup();

    const productDetailsSection = await screen.findByRole('region', {
      name: 'Product details',
    });
    await user.click(
      within(productDetailsSection).getByRole('button', { name: 'Edit' })
    );

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(updateProductGroupMock).not.toHaveBeenCalled();

    const restoredEditButton = await within(productDetailsSection).findByRole(
      'button',
      { name: 'Edit' }
    );
    await waitFor(() => {
      expect(restoredEditButton).toHaveFocus();
    });
  });

  it('activates a Draft product permanently via confirmation dialog', async () => {
    const draftGroup = createProductGroupFixture();
    const activeGroup = createProductGroupFixture({
      status: PRODUCT_STATUS.ACTIVE,
    });

    getProductGroupMock
      .mockResolvedValueOnce({
        ok: true,
        data: draftGroup,
      })
      .mockResolvedValueOnce({
        ok: true,
        data: activeGroup,
      });

    updateProductGroupMock.mockResolvedValue({
      ok: true,
      data: activeGroup,
    });

    const user = userEvent.setup();
    const { queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const productDetailsSection = await screen.findByRole('region', {
      name: 'Product details',
    });

    await user.click(
      within(productDetailsSection).getByRole('button', { name: 'Activate' })
    );

    const dialog = await screen.findByRole('dialog', {
      name: 'Activate product',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Activate' }));

    await waitFor(() => {
      expect(updateProductGroupMock).toHaveBeenCalledWith({
        productGroupId: 42,
        status: PRODUCT_STATUS.ACTIVE,
      });
    });

    await waitFor(() => {
      expect(
        within(productDetailsSection).queryByRole('button', {
          name: 'Activate',
        })
      ).not.toBeInTheDocument();
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productGroupsQueryKeys.detail(42),
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productGroupsQueryKeys.list,
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productVariantsQueryKeys.list,
    });
  });

  it('deletes a Draft product after confirmation and redirects to the products list', async () => {
    getProductGroupMock.mockResolvedValue({
      ok: true,
      data: createProductGroupFixture(),
    });
    deleteProductGroupMock.mockResolvedValue({
      ok: true,
      data: undefined,
    });

    const user = userEvent.setup();
    const { queryClient } = setup();
    const removeQueriesSpy = vi.spyOn(queryClient, 'removeQueries');
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const productDetailsSection = await screen.findByRole('region', {
      name: 'Product details',
    });
    await user.click(
      within(productDetailsSection).getByRole('button', {
        name: 'Actions for Classic Cotton Tee',
      })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete product' })
    );

    const dialog = await screen.findByRole('dialog', {
      name: 'Delete product',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(deleteProductGroupMock).toHaveBeenCalledWith(42);
    });
    await waitFor(() => {
      expect(routerMocks.replace).toHaveBeenCalledWith(clientRoutes.products);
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
    expect(getProductGroupMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Loading product...')).not.toBeInTheDocument();
  });

  it('replaces the route directly when deleting a Draft product after selecting a variant', async () => {
    const productWithTwoVariants = createProductGroupFixture({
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
    });

    getProductGroupMock.mockResolvedValue({
      ok: true,
      data: productWithTwoVariants,
    });
    deleteProductGroupMock.mockResolvedValue({
      ok: true,
      data: undefined,
    });

    const pushStateSpy = vi.spyOn(window.history, 'pushState');
    const historyGoSpy = vi.spyOn(window.history, 'go');

    try {
      const user = userEvent.setup();
      setup();

      const variantsRegion = await screen.findByRole('region', {
        name: 'Product variants',
      });
      await user.click(
        within(variantsRegion).getByRole('button', {
          name: /Classic Cotton Tee M/i,
        })
      );
      expect(window.location.search).toBe('?variant=102');
      expect(pushStateSpy).not.toHaveBeenCalled();

      const productDetailsSection = screen.getByRole('region', {
        name: 'Product details',
      });
      await user.click(
        within(productDetailsSection).getByRole('button', {
          name: 'Actions for Classic Cotton Tee',
        })
      );
      await user.click(
        await screen.findByRole('menuitem', { name: 'Delete product' })
      );

      const dialog = await screen.findByRole('dialog', {
        name: 'Delete product',
      });
      await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

      await waitFor(() => {
        expect(routerMocks.replace).toHaveBeenCalledWith(clientRoutes.products);
      });
      expect(historyGoSpy).not.toHaveBeenCalled();
      expect(getProductGroupMock).toHaveBeenCalledTimes(1);
    } finally {
      pushStateSpy.mockRestore();
      historyGoSpy.mockRestore();
    }
  });

  it('keeps the user on the detail page and preserves caches when deleting a Draft product fails', async () => {
    getProductGroupMock.mockResolvedValue({
      ok: true,
      data: createProductGroupFixture(),
    });
    deleteProductGroupMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Only draft products can be deleted.',
      },
    });

    const user = userEvent.setup();
    const { queryClient } = setup();
    const removeQueriesSpy = vi.spyOn(queryClient, 'removeQueries');
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const productDetailsSection = await screen.findByRole('region', {
      name: 'Product details',
    });
    await user.click(
      within(productDetailsSection).getByRole('button', {
        name: 'Actions for Classic Cotton Tee',
      })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete product' })
    );

    const dialog = await screen.findByRole('dialog', {
      name: 'Delete product',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(
      await screen.findByText('Only draft products can be deleted.')
    ).toBeVisible();
    expect(dialog).toBeVisible();
    expect(
      within(dialog).getByRole('button', { name: 'Delete' })
    ).toBeEnabled();
    expect(routerMocks.replace).not.toHaveBeenCalled();
    expect(removeQueriesSpy).not.toHaveBeenCalled();
    expect(invalidateQueriesSpy).not.toHaveBeenCalled();
  });

  it('renders an Active product as read-only without a status banner, Locked wording, or Switch to Draft controls', async () => {
    getProductGroupMock.mockResolvedValue({
      ok: true,
      data: createProductGroupFixture({
        status: PRODUCT_STATUS.ACTIVE,
        productVariants: [
          {
            id: 101,
            name: 'Classic Cotton Tee S',
            description: '',
            status: PRODUCT_STATUS.ACTIVE,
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
        ],
      }),
    });

    setup();

    expect(
      await screen.findByRole('heading', { name: 'Classic Cotton Tee' })
    ).toBeVisible();
    const productDetailsSection = screen.getByRole('region', {
      name: 'Product details',
    });
    expect(within(productDetailsSection).getByText('Active')).toBeVisible();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Edit' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Activate' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Actions for Classic Cotton Tee' })
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/locked/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/switch to draft/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/live/i)).not.toBeInTheDocument();
  });
});
