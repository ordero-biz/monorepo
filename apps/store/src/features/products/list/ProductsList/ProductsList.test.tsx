import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  getProductGroups,
  getProductVariants,
} from '@/lib/client/api/products';
import { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { ProductsList } from './ProductsList';
import type { ProductsListProps } from './types';

const mocks = vi.hoisted(() => ({
  pathname: '/products',
  push: vi.fn(),
  searchParams: new URLSearchParams(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  usePathname: () => mocks.pathname,
  useRouter: () => ({
    push: mocks.push,
  }),
  useSearchParams: () => mocks.searchParams,
}));

vi.mock('@/lib/client/api/products', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/products')>(
    '@/lib/client/api/products'
  )),
  getProductGroups: vi.fn(),
  getProductVariants: vi.fn(),
}));

const getProductVariantsMock = vi.mocked(getProductVariants);
const getProductGroupsMock = vi.mocked(getProductGroups);
const setPaginationMock = vi.fn();
const onCategoryChangeMock = vi.fn();

const createPagination = ({ page = 1, size = 10 } = {}) => ({
  page,
  setPagination: setPaginationMock,
  size,
});

const productVariant = {
  id: 1,
  name: 'Running Shoes / Blue / 42',
  description: 'Lightweight daily trainer',
  sku: 'RUN-BLU-42',
  barcode: '1234567890',
  unitOfMeasurement: {
    id: 3,
    name: 'Piece',
    symbol: 'pc',
    status: 'ACTIVE' as const,
  },
  createdAt: '2026-07-20T18:23:01.675Z',
  status: 'ACTIVE' as const,
  product: { id: 2, name: 'Running Shoes' },
};

const productGroup = {
  id: 2,
  name: 'Running Shoes',
  description: 'Lightweight daily trainer',
  status: 'ACTIVE' as const,
  createdAt: '2026-07-03T07:20:30.291Z',
  category: {
    id: 2,
    name: 'Footwear',
    status: 'ACTIVE' as const,
    createdAt: '2026-07-01T07:20:30.291Z',
  },
};

const { setup } = prepareStoreSetup<ProductsListProps>({
  component: ProductsList,
  props: {
    categoryFilter: {
      onValueChange: onCategoryChangeMock,
      value: [],
    },
    listMode: PRODUCTS_LIST_MODE.variants,
    onListModeChange: vi.fn(),
    pagination: createPagination(),
    search: {
      onClear: vi.fn(),
      onSubmit: vi.fn(),
      onValueChange: vi.fn(),
      value: '',
    },
  },
});

describe('ProductsList', () => {
  beforeEach(() => {
    getProductVariantsMock.mockReset();
    getProductGroupsMock.mockReset();
    setPaginationMock.mockReset();
    onCategoryChangeMock.mockReset();
    mocks.push.mockReset();
    mocks.searchParams = new URLSearchParams();
  });

  it('renders a loading state while products are loading', () => {
    getProductVariantsMock.mockReturnValue(new Promise(() => {}));

    setup();

    expect(screen.getByText('Loading products...')).toBeVisible();
    expect(
      screen.getByRole('searchbox', { name: 'Search products' })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Filters' })).toBeDisabled();
    expect(getProductGroupsMock).not.toHaveBeenCalled();
  });

  it('renders an error state and retries loading products', async () => {
    getProductVariantsMock
      .mockResolvedValueOnce({
        ok: false,
        error: {
          status: 500,
          message: 'Could not load products.',
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          content: [productVariant],
          page: {
            size: 10,
            number: 0,
            totalElements: 1,
            totalPages: 1,
          },
        },
      });

    const user = userEvent.setup();

    setup();

    expect(
      await screen.findByText("We couldn't load your products right now.")
    ).toBeVisible();
    expect(
      screen.getByRole('group', { name: 'Product list mode' })
    ).toBeVisible();
    expect(
      screen.queryByRole('searchbox', { name: 'Search products' })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Running Shoes / Blue / 42')).toBeVisible();
    expect(getProductVariantsMock).toHaveBeenCalledTimes(2);
  });

  it('renders product variant table rows by default', async () => {
    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [productVariant],
        page: {
          size: 10,
          number: 0,
          totalElements: 1,
          totalPages: 1,
        },
      },
    });

    setup();

    expect(
      await screen.findByRole('table', { name: 'Variants list' })
    ).toBeVisible();
    expect(screen.getByText('RS')).toBeVisible();
    expect(screen.getByText('Running Shoes / Blue / 42')).toBeVisible();
    expect(
      screen.queryByText('Lightweight daily trainer')
    ).not.toBeInTheDocument();
    expect(screen.getByText('RUN-BLU-42')).toBeVisible();
    expect(screen.getByText('1234567890')).toBeVisible();
    expect(screen.getByText('Active')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Copy SKU' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Copy barcode' })).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Running Shoes / Blue / 42' })
    ).toHaveAttribute('href', '/products/2?variant=1');
    expect(screen.getByRole('link', { name: 'Running Shoes' })).toHaveAttribute(
      'href',
      '/products/2'
    );
    expect(screen.getByRole('columnheader', { name: 'Product' })).toBeVisible();
    expect(
      screen.queryByRole('columnheader', { name: 'Attributes' })
    ).not.toBeInTheDocument();
    expect(screen.getByText('20 Jul 2026')).toBeVisible();
    expect(
      screen.queryByRole('columnheader', { name: /SKU/ })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Barcode/ })
    ).not.toBeInTheDocument();
    expect(getProductGroupsMock).not.toHaveBeenCalled();
  });

  it('renders product rows when products mode is active', async () => {
    getProductGroupsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [productGroup],
        page: {
          size: 10,
          number: 0,
          totalElements: 1,
          totalPages: 1,
        },
      },
    });

    setup({
      listMode: PRODUCTS_LIST_MODE.products,
    });

    expect(await screen.findByText('Running Shoes')).toBeVisible();
    expect(screen.getByText('RS')).toBeVisible();
    expect(
      screen.queryByText('Lightweight daily trainer')
    ).not.toBeInTheDocument();
    expect(screen.getByText('Active')).toBeVisible();
    expect(screen.getByText('Footwear')).toBeVisible();
    expect(screen.getByText('03 Jul 2026')).toBeVisible();
    expect(getProductVariantsMock).not.toHaveBeenCalled();
  });

  it('requests product variants with pagination input and search', async () => {
    const paginationInput = {
      page: 2,
      size: 10,
      sort: ['name,asc'],
    };

    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: {
          size: 10,
          number: 2,
          totalElements: 0,
          totalPages: 0,
        },
      },
    });

    setup({
      filter: { search: 'shoes' },
      paginationInput,
    });

    await waitFor(() => {
      expect(getProductVariantsMock).toHaveBeenCalledWith(paginationInput, {
        search: 'shoes',
      });
    });
    expect(
      await screen.findByText('No variants match your search.')
    ).toBeVisible();
  });

  it('announces the result count only after the new search results arrive', async () => {
    let resolveSearch: (
      value: Awaited<ReturnType<typeof getProductVariants>>
    ) => void = () => {};

    getProductVariantsMock
      .mockResolvedValueOnce({
        ok: true,
        data: {
          content: [productVariant],
          page: {
            size: 10,
            number: 0,
            totalElements: 3,
            totalPages: 1,
          },
        },
      })
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveSearch = resolve;
        })
      );

    const { renderResult } = setup();

    await screen.findByText('Running Shoes / Blue / 42');
    expect(screen.getByText('3')).toBeVisible();

    renderResult.rerender({ filter: { search: 'trail' } });

    await waitFor(() => {
      expect(getProductVariantsMock).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByText('3')).toHaveClass('opacity-50');

    resolveSearch({
      ok: true,
      data: {
        content: [],
        page: {
          size: 10,
          number: 0,
          totalElements: 0,
          totalPages: 0,
        },
      },
    });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('0 products found');
    });
    expect(screen.getByText('0')).toBeVisible();
  });

  it('renders current server page rows without client-side pagination', async () => {
    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [
          {
            ...productVariant,
            id: 2,
            name: 'Trail Shoes / Green / 42',
          },
        ],
        page: {
          size: 1,
          number: 1,
          totalElements: 2,
          totalPages: 2,
        },
      },
    });

    setup({
      paginationInput: {
        page: 2,
        size: 1,
      },
      pagination: createPagination({
        page: 2,
        size: 1,
      }),
    });

    expect(await screen.findByText('Trail Shoes / Green / 42')).toBeVisible();
    expect(screen.getByText('2-2 of 2')).toBeVisible();
  });

  it('renders an empty state when there are no products', async () => {
    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: {
          size: 10,
          number: 0,
          totalElements: 0,
          totalPages: 0,
        },
      },
    });

    setup();

    expect(await screen.findByText('No variants found.')).toBeVisible();
  });

  it('shows the applied category and clears it', async () => {
    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
      },
    });
    const user = userEvent.setup();

    setup({
      categoryFilter: {
        onValueChange: onCategoryChangeMock,
        value: [{ id: 4, name: 'Grains' }],
      },
      filter: { categoryIds: [4] },
    });

    expect(
      await screen.findByText('No variants match these filters.')
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Filters, 1 applied' })
    ).toBeVisible();
    const appliedFilters = screen.getByRole('list', {
      name: 'Applied filters',
    });
    expect(appliedFilters).toHaveTextContent('Category:Grains');

    await user.click(
      screen.getByRole('button', { name: 'Remove Category Grains' })
    );
    expect(onCategoryChangeMock).toHaveBeenLastCalledWith([]);
    expect(
      screen.getByRole('button', { name: 'Filters, 1 applied' })
    ).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(onCategoryChangeMock).toHaveBeenCalledTimes(2);

    await user.click(
      screen.getByRole('button', { name: 'Filters, 1 applied' })
    );
    await user.click(screen.getByRole('button', { name: 'Clear categories' }));
    expect(onCategoryChangeMock).toHaveBeenCalledTimes(3);
    expect(onCategoryChangeMock).toHaveBeenLastCalledWith([]);
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveFocus();
  });

  it('removes one of several applied categories', async () => {
    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [productVariant],
        page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
      },
    });
    const user = userEvent.setup();

    setup({
      categoryFilter: {
        onValueChange: onCategoryChangeMock,
        value: [
          { id: 4, name: 'Grains' },
          { id: 7, name: 'Oils' },
        ],
      },
      filter: { categoryIds: [4, 7] },
    });

    expect(
      await screen.findByRole('button', { name: 'Filters, 2 applied' })
    ).toBeVisible();
    await user.click(
      await screen.findByRole('button', { name: 'Remove Category Grains' })
    );

    expect(onCategoryChangeMock).toHaveBeenLastCalledWith([
      { id: 7, name: 'Oils' },
    ]);
    expect(screen.getByRole('button', { name: 'Clear all' })).toHaveFocus();
  });

  it('delegates pagination changes to the supplied controller', async () => {
    mocks.searchParams = new URLSearchParams('page=1&size=25&sort=name%2Casc');
    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: {
          size: 10,
          number: 0,
          totalElements: 51,
          totalPages: 3,
        },
      },
    });
    const user = userEvent.setup();

    const { pagination } = setup({
      paginationInput: {
        page: 1,
        size: 25,
        sort: ['name,asc'],
      },
      pagination: createPagination({
        page: 1,
        size: 25,
      }),
    });

    await user.click(
      await screen.findByRole('button', { name: 'Go to next page' })
    );

    if (!pagination) {
      throw new Error('Expected a pagination controller.');
    }

    expect(pagination.setPagination).toHaveBeenCalledWith({
      page: 2,
      size: 25,
    });
  });

  it('shows Products as the active list mode and switches to Variants', async () => {
    getProductGroupsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [productGroup],
        page: {
          size: 10,
          number: 0,
          totalElements: 1,
          totalPages: 1,
        },
      },
    });
    const user = userEvent.setup();
    const onListModeChange = vi.fn();
    setup({
      listMode: PRODUCTS_LIST_MODE.products,
      onListModeChange,
    });

    await screen.findByText('Running Shoes');
    expect(
      screen.getByRole('group', { name: 'Product list mode' })
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Products' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: 'Variants' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );

    await user.click(screen.getByRole('button', { name: 'Variants' }));

    expect(onListModeChange).toHaveBeenCalledWith(PRODUCTS_LIST_MODE.variants);
  });

  it('suggests switching to Variants when a Products search has no matches', async () => {
    getProductGroupsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: {
          size: 10,
          number: 0,
          totalElements: 0,
          totalPages: 0,
        },
      },
    });

    setup({
      filter: { search: 'SKU-123' },
      listMode: PRODUCTS_LIST_MODE.products,
    });

    expect(
      await screen.findByText(
        'No products match your search. Searching by SKU or barcode? Switch to Variants.'
      )
    ).toBeVisible();
  });

  it('keeps the active mode when clicking the already selected toggle button', async () => {
    getProductGroupsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [productGroup],
        page: {
          size: 10,
          number: 0,
          totalElements: 1,
          totalPages: 1,
        },
      },
    });
    const user = userEvent.setup();
    const onListModeChange = vi.fn();
    setup({
      listMode: PRODUCTS_LIST_MODE.products,
      onListModeChange,
    });

    await screen.findByText('Running Shoes');

    await user.click(screen.getByRole('button', { name: 'Products' }));

    expect(onListModeChange).not.toHaveBeenCalled();
  });

  it('keeps applied filters clearable on error and focuses the heading after clearing', async () => {
    getProductVariantsMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not load products.' },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          content: [productVariant],
          page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
        },
      });
    const user = userEvent.setup();

    const { renderResult } = setup({
      categoryFilter: {
        onValueChange: onCategoryChangeMock,
        value: [{ id: 4, name: 'Grains' }],
      },
      filter: { categoryIds: [4] },
    });

    expect(
      await screen.findByText("We couldn't load your products right now.")
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Remove Category Grains' })
    );

    expect(onCategoryChangeMock).toHaveBeenCalledWith([]);
    expect(screen.getByRole('heading', { name: 'Variants' })).toHaveFocus();

    // Even when clearing transitions straight to loaded data, focus lands on the heading.
    renderResult.rerender({
      categoryFilter: {
        onValueChange: onCategoryChangeMock,
        value: [],
      },
      filter: undefined,
    });

    expect(await screen.findByText('Running Shoes / Blue / 42')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Variants' })).toHaveFocus();
  });

  it('focuses the heading when removing one of several categories exits the error card', async () => {
    getProductVariantsMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not load products.' },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          content: [productVariant],
          page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
        },
      });
    const user = userEvent.setup();

    const { renderResult } = setup({
      categoryFilter: {
        onValueChange: onCategoryChangeMock,
        value: [
          { id: 4, name: 'Grains' },
          { id: 7, name: 'Oils' },
        ],
      },
      filter: { categoryIds: [4, 7] },
    });

    await screen.findByText("We couldn't load your products right now.");
    await user.click(
      screen.getByRole('button', { name: 'Remove Category Grains' })
    );
    renderResult.rerender({
      categoryFilter: {
        onValueChange: onCategoryChangeMock,
        value: [{ id: 7, name: 'Oils' }],
      },
      filter: { categoryIds: [7] },
    });

    expect(await screen.findByText('Running Shoes / Blue / 42')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Variants' })).toHaveFocus();
  });

  it('hides the stale drawer result count while a new search loads', async () => {
    let resolveSearch: (
      value: Awaited<ReturnType<typeof getProductVariants>>
    ) => void = () => {};

    getProductVariantsMock
      .mockResolvedValueOnce({
        ok: true,
        data: {
          content: [productVariant],
          page: { size: 10, number: 0, totalElements: 12, totalPages: 2 },
        },
      })
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveSearch = resolve;
        })
      );
    const user = userEvent.setup();

    const { renderResult } = setup();

    await screen.findByText('Running Shoes / Blue / 42');
    renderResult.rerender({ filter: { search: 'trail' } });

    await waitFor(() => {
      expect(getProductVariantsMock).toHaveBeenCalledTimes(2);
    });
    await user.click(screen.getByRole('button', { name: 'Filters' }));
    expect(
      screen.getByRole('button', { name: 'Show results' })
    ).toBeInTheDocument();

    resolveSearch({
      ok: true,
      data: {
        content: [],
        page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
      },
    });

    expect(
      await screen.findByRole('button', { name: 'Show 0 results' })
    ).toBeInTheDocument();
  });

  it('suggests switching to Variants when a Products search has no matches even with a category filter', async () => {
    getProductGroupsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: {
          size: 10,
          number: 0,
          totalElements: 0,
          totalPages: 0,
        },
      },
    });

    setup({
      categoryFilter: {
        onValueChange: onCategoryChangeMock,
        value: [{ id: 4, name: 'Grains' }],
      },
      filter: { categoryIds: [4], search: 'SKU-123' },
      listMode: PRODUCTS_LIST_MODE.products,
    });

    expect(
      await screen.findByText(
        'No products match your search. Searching by SKU or barcode? Switch to Variants.'
      )
    ).toBeVisible();
  });

  it('replaces an out-of-range page with the last available page', async () => {
    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: {
          size: 10,
          number: 4,
          totalElements: 15,
          totalPages: 2,
        },
      },
    });

    const { pagination } = setup({
      paginationInput: { page: 5, size: 10 },
      pagination: createPagination({ page: 5, size: 10 }),
    });

    if (!pagination) {
      throw new Error('Expected a pagination controller.');
    }

    await waitFor(() => {
      expect(pagination.setPagination).toHaveBeenCalledWith({
        page: 2,
        replace: true,
        size: 10,
      });
    });
  });
});
