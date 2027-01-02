import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getCategories, getCategory } from '@/lib/client/api/categories';
import {
  getProductGroups,
  getProductVariants,
} from '@/lib/client/api/products';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { ProductsListView } from './ProductsListView';

const mocks = vi.hoisted(() => ({
  pathname: '/products',
  push: vi.fn(),
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  usePathname: () => mocks.pathname,
  useRouter: () => ({
    push: mocks.push,
    replace: mocks.replace,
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

vi.mock('@/lib/client/api/categories', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/categories')>(
    '@/lib/client/api/categories'
  )),
  getCategories: vi.fn(),
  getCategory: vi.fn(),
}));

const getCategoriesMock = vi.mocked(getCategories);
const getCategoryMock = vi.mocked(getCategory);
const getProductVariantsMock = vi.mocked(getProductVariants);
const getProductGroupsMock = vi.mocked(getProductGroups);

const { setup } = prepareStoreSetup({
  component: ProductsListView,
});

describe('ProductsListView', () => {
  beforeEach(() => {
    getProductVariantsMock.mockReset();
    getProductGroupsMock.mockReset();
    getCategoriesMock.mockReset();
    getCategoryMock.mockReset();
    mocks.push.mockReset();
    mocks.replace.mockReset();
    mocks.searchParams = new URLSearchParams();
  });

  it('switches from variants to products', async () => {
    mocks.searchParams = new URLSearchParams('page=2&size=25&sort=name%2Casc');
    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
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
              status: 'ACTIVE',
            },
            createdAt: '2026-07-20T18:23:01.675Z',
            status: 'ACTIVE',
            product: { id: 1, name: 'Jasmine Rice' },
          },
        ],
        page: {
          size: 10,
          number: 0,
          totalElements: 1,
          totalPages: 1,
        },
      },
    });
    getProductGroupsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [
          {
            id: 2,
            name: 'Running Shoes',
            description: 'Lightweight daily trainer',
            status: 'ACTIVE',
            createdAt: '2026-07-03T07:20:30.291Z',
            category: {
              id: 3,
              name: 'Footwear',
              status: 'ACTIVE',
              createdAt: '2026-07-01T07:20:30.291Z',
            },
          },
        ],
        page: {
          size: 10,
          number: 0,
          totalElements: 1,
          totalPages: 1,
        },
      },
    });
    const user = userEvent.setup();

    setup({
      paginationInput: {
        page: 2,
        size: 25,
        sort: ['name,asc'],
      },
    });

    expect(await screen.findByText('Running Shoes / Blue / 42')).toBeVisible();
    expect(getProductGroupsMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Products' }));

    expect(mocks.push).toHaveBeenCalledWith(
      '/products?page=1&size=25&sort=name%2Casc&listMode=products',
      { scroll: false }
    );

    expect(await screen.findByText('Running Shoes')).toBeVisible();
    expect(screen.getByText('Footwear')).toBeVisible();
    expect(screen.getByText('1-1 of 1')).toBeVisible();
    expect(getProductGroupsMock).toHaveBeenCalledWith(
      {
        page: 1,
        size: 25,
        sort: ['name,asc'],
      },
      undefined
    );
  });

  it('searches from the first page and keeps the search across list modes', async () => {
    mocks.searchParams = new URLSearchParams('page=2&size=25');
    const emptyPage = {
      ok: true as const,
      data: {
        content: [],
        page: { size: 25, number: 0, totalElements: 0, totalPages: 0 },
      },
    };
    getProductVariantsMock.mockResolvedValue(emptyPage);
    getProductGroupsMock.mockResolvedValue(emptyPage);
    const user = userEvent.setup();

    setup();

    await screen.findByText('No variants found.');
    const searchField = screen.getByRole('searchbox', {
      name: 'Search products',
    });
    await user.type(searchField, 'shoes');

    expect(
      await screen.findByText('No variants match your search.')
    ).toBeVisible();
    expect(searchField).toHaveFocus();
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      '/products?page=1&size=25&search=shoes',
      { scroll: false }
    );
    expect(getProductVariantsMock).toHaveBeenLastCalledWith(
      { page: 1, size: 25 },
      { search: 'shoes' }
    );

    await user.click(screen.getByRole('button', { name: 'Products' }));

    expect(mocks.push).toHaveBeenCalledWith(
      '/products?page=1&size=25&search=shoes&listMode=products',
      { scroll: false }
    );
    expect(getProductGroupsMock).toHaveBeenLastCalledWith(
      { page: 1, size: 25 },
      { search: 'shoes' }
    );
  });

  it('filters by several categories from the first page and keeps them across list modes', async () => {
    mocks.searchParams = new URLSearchParams('page=2&size=25');
    const emptyPage = {
      ok: true as const,
      data: {
        content: [],
        page: { size: 25, number: 0, totalElements: 0, totalPages: 0 },
      },
    };
    const grains = {
      createdAt: '2026-07-01T10:54:34.839Z',
      id: 4,
      name: 'Grains',
      sortOrder: 10,
      status: 'ACTIVE' as const,
    };
    const oils = { ...grains, id: 7, name: 'Oils' };
    getProductVariantsMock.mockResolvedValue(emptyPage);
    getProductGroupsMock.mockResolvedValue(emptyPage);
    getCategoriesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [grains, oils],
        page: { number: 0, size: 100, totalElements: 2, totalPages: 1 },
      },
    });
    getCategoryMock.mockImplementation(async (id) => ({
      ok: true,
      data: id === oils.id ? oils : grains,
    }));
    const user = userEvent.setup();

    setup();

    await screen.findByText('No variants found.');
    await user.click(screen.getByRole('button', { name: 'Filters' }));
    await user.click(screen.getByRole('combobox', { name: 'Category' }));
    await user.click(await screen.findByRole('option', { name: 'Grains' }));

    expect(mocks.push).toHaveBeenCalledExactlyOnceWith(
      '/products?page=1&size=25&categoryIds=4',
      { scroll: false }
    );
    await user.click(screen.getByRole('option', { name: 'Oils' }));
    expect(mocks.push).toHaveBeenLastCalledWith(
      '/products?page=1&size=25&categoryIds=4&categoryIds=7',
      { scroll: false }
    );
    expect(getProductVariantsMock).toHaveBeenLastCalledWith(
      { page: 1, size: 25 },
      { categoryIds: [4, 7] }
    );
    expect(
      await screen.findByText('No variants match these filters.')
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Close filters' }));
    expect(
      screen.getByRole('list', { name: 'Applied filters' })
    ).toHaveTextContent('Category:GrainsOils');

    await user.click(screen.getByRole('button', { name: 'Products' }));
    expect(getProductGroupsMock).toHaveBeenLastCalledWith(
      { page: 1, size: 25 },
      { categoryIds: [4, 7] }
    );
  });

  it('keeps pagination reset when list modes change before navigation settles', async () => {
    mocks.searchParams = new URLSearchParams('page=2&size=25&sort=name%2Casc');
    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: {
          size: 25,
          number: 0,
          totalElements: 0,
          totalPages: 0,
        },
      },
    });
    getProductGroupsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: {
          size: 25,
          number: 0,
          totalElements: 0,
          totalPages: 0,
        },
      },
    });
    const user = userEvent.setup();

    setup({
      paginationInput: {
        page: 2,
        size: 25,
        sort: ['name,asc'],
      },
    });

    await screen.findByText('No variants found.');
    await user.click(screen.getByRole('button', { name: 'Products' }));
    await user.click(screen.getByRole('button', { name: 'Variants' }));

    expect(mocks.push).toHaveBeenLastCalledWith(
      '/products?page=1&size=25&sort=name%2Casc&listMode=variants',
      { scroll: false }
    );
    expect(getProductVariantsMock).toHaveBeenLastCalledWith(
      {
        page: 1,
        size: 25,
        sort: ['name,asc'],
      },
      undefined
    );
  });
});
