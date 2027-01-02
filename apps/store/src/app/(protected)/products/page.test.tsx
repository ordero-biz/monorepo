import { render, screen } from '@testing-library/react';
import { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import { categoriesQueryKeys } from '@/lib/query/categories/categoriesQueryKeys';
import {
  productGroupsQueryKeys,
  productVariantsQueryKeys,
} from '@/lib/query/products/productsQueryKeys';
import { getServerCategory } from '@/lib/server/api/categories';
import {
  getServerProductGroups,
  getServerProductVariants,
} from '@/lib/server/api/products';
import type { PaginationSearchInput } from '@/lib/utils/url';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import ProductsPage from './page';

const productsListViewMock = vi.hoisted(() => vi.fn());

vi.mock('@/features/products', async () => ({
  ...(await vi.importActual<typeof import('@/features/products')>(
    '@/features/products'
  )),
  ProductsListView: (props: { paginationInput?: PaginationSearchInput }) => {
    productsListViewMock(props);

    return <div>Products list view</div>;
  },
}));

vi.mock('@/lib/server/api/products', () => ({
  getServerProductGroups: vi.fn(),
  getServerProductVariants: vi.fn(),
}));

vi.mock('@/lib/server/api/categories', () => ({
  getServerCategory: vi.fn(),
}));

const getServerCategoryMock = vi.mocked(getServerCategory);
const getServerProductGroupsMock = vi.mocked(getServerProductGroups);
const getServerProductVariantsMock = vi.mocked(getServerProductVariants);

describe('ProductsPage', () => {
  beforeEach(() => {
    getServerCategoryMock.mockReset();
    getServerProductGroupsMock.mockReset();
    getServerProductVariantsMock.mockReset();
    productsListViewMock.mockReset();
  });

  it('prefetches variants by default and hydrates the query cache', async () => {
    const productVariants = {
      content: [
        {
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
        },
      ],
      page: {
        size: 10,
        number: 0,
        totalElements: 1,
        totalPages: 1,
      },
    };
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);

    getServerProductVariantsMock.mockResolvedValue({
      ok: true,
      data: productVariants,
    });

    render(await ProductsPage(), {
      wrapper: TestQueryProvider,
    });

    expect(screen.getByText('Products list view')).toBeVisible();
    expect(getServerProductVariantsMock).toHaveBeenCalledWith(
      {
        page: 1,
        size: 10,
      },
      undefined
    );
    expect(getServerProductGroupsMock).not.toHaveBeenCalled();
    expect(productsListViewMock).toHaveBeenCalledWith({
      paginationInput: {
        page: 1,
        size: 10,
      },
    });
    expect(
      queryClient.getQueryData(
        productVariantsQueryKeys.listPage({
          page: 1,
          size: 10,
        })
      )
    ).toEqual(productVariants);
  });

  it('prefetches variants with pagination and search from the URL search params', async () => {
    const productVariants = {
      content: [],
      page: {
        size: 10,
        number: 2,
        totalElements: 0,
        totalPages: 0,
      },
    };
    const paginationInput = {
      page: 2,
      size: 10,
      sort: ['name,asc', 'createdAt,desc'],
    };
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);

    getServerProductVariantsMock.mockResolvedValue({
      ok: true,
      data: productVariants,
    });

    render(
      await ProductsPage({
        searchParams: Promise.resolve({
          page: '2',
          size: '10',
          sort: ['name,asc', 'createdAt,desc'],
          search: 'shoes',
        }),
      }),
      {
        wrapper: TestQueryProvider,
      }
    );

    expect(getServerProductVariantsMock).toHaveBeenCalledWith(paginationInput, {
      search: 'shoes',
    });
    expect(productsListViewMock).toHaveBeenCalledWith({
      paginationInput,
    });
    expect(
      queryClient.getQueryData(
        productVariantsQueryKeys.listPage(paginationInput, { search: 'shoes' })
      )
    ).toEqual(productVariants);
  });

  it('prefetches the filtered list and the categories named in the URL', async () => {
    const productVariants = {
      content: [],
      page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
    };
    const category = {
      createdAt: '2026-07-01T10:54:34.839Z',
      id: 4,
      name: 'Grains',
      sortOrder: 10,
      status: 'ACTIVE' as const,
    };
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);

    getServerProductVariantsMock.mockResolvedValue({
      ok: true,
      data: productVariants,
    });
    getServerCategoryMock.mockImplementation(async (id) => ({
      ok: true,
      data: { ...category, id: Number(id) },
    }));

    render(
      await ProductsPage({
        searchParams: Promise.resolve({ categoryIds: ['4', '7'] }),
      }),
      { wrapper: TestQueryProvider }
    );

    expect(getServerProductVariantsMock).toHaveBeenCalledWith(
      { page: 1, size: 10 },
      { categoryIds: [4, 7] }
    );
    expect(queryClient.getQueryData(categoriesQueryKeys.detail(4))).toEqual(
      category
    );
    expect(queryClient.getQueryData(categoriesQueryKeys.detail(7))).toEqual({
      ...category,
      id: 7,
    });
  });

  it('prefetches products when requested by the URL search params', async () => {
    const productGroups = {
      content: [],
      page: {
        size: 10,
        number: 0,
        totalElements: 0,
        totalPages: 0,
      },
    };
    const paginationInput = {
      page: 1,
      size: 10,
    };
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);

    getServerProductGroupsMock.mockResolvedValue({
      ok: true,
      data: productGroups,
    });

    render(
      await ProductsPage({
        searchParams: Promise.resolve({
          listMode: PRODUCTS_LIST_MODE.products,
        }),
      }),
      {
        wrapper: TestQueryProvider,
      }
    );

    expect(getServerProductGroupsMock).toHaveBeenCalledWith(
      paginationInput,
      undefined
    );
    expect(getServerProductVariantsMock).not.toHaveBeenCalled();
    expect(
      queryClient.getQueryData(productGroupsQueryKeys.listPage(paginationInput))
    ).toEqual(productGroups);
  });
});
