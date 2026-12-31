import { QueryClient } from '@tanstack/react-query';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import {
  productGroupQueryOptions,
  productGroupsListQueryOptions,
  productVariantsListQueryOptions,
} from './productsQueryOptions';

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

describe('productGroupsListQueryOptions', () => {
  it('uses a stable paginated key and unwraps fetched product groups', async () => {
    const input = { page: 1, size: 10, sort: ['name,asc'] };
    const filter = { search: 'tote' };
    const productGroups = {
      content: [
        {
          id: 1,
          name: 'Canvas Tote',
          description: 'Reusable bag',
          status: PRODUCT_STATUS.ACTIVE,
          createdAt: '2026-07-01T10:54:34.839Z',
          category: {
            id: 2,
            name: 'Bags',
            status: 'ACTIVE' as const,
            createdAt: '2026-07-01T10:54:34.839Z',
          },
        },
      ],
      page: { size: 10, number: 1, totalElements: 11, totalPages: 2 },
    };
    const fetchProductGroups = vi.fn(async () => ({
      ok: true as const,
      data: productGroups,
    }));
    const options = productGroupsListQueryOptions(
      fetchProductGroups,
      input,
      filter
    );

    expect(productGroupsListQueryOptions(fetchProductGroups).queryKey).toEqual([
      'product-groups',
      'list',
      {},
      {},
    ]);
    expect(options.queryKey).toEqual(['product-groups', 'list', input, filter]);
    await expect(createQueryClient().fetchQuery(options)).resolves.toEqual(
      productGroups
    );
    expect(fetchProductGroups).toHaveBeenCalledWith(input, filter);
  });

  it('throws the normalized API error from the fetcher', async () => {
    const error = {
      status: 500,
      message: 'Could not load product groups.',
    };
    const options = productGroupsListQueryOptions(async () => ({
      ok: false as const,
      error,
    }));

    await expect(createQueryClient().fetchQuery(options)).rejects.toEqual(
      error
    );
  });
});

describe('productGroupQueryOptions', () => {
  it('uses a normalized string detail key and unwraps the fetched product group', async () => {
    const productGroup = {
      id: 42,
      name: 'Classic Cotton Tee',
      description: 'Heavyweight cotton',
      status: PRODUCT_STATUS.DRAFT,
      createdAt: '2026-07-03T07:20:30.291Z',
      category: {
        id: 2,
        name: 'Apparel',
        status: 'ACTIVE' as const,
        createdAt: '2026-07-01T07:20:30.291Z',
      },
    };
    const fetchProductGroup = vi.fn(async () => ({
      ok: true as const,
      data: productGroup,
    }));
    const options = productGroupQueryOptions(42, fetchProductGroup);

    expect(options.queryKey).toEqual(['product-groups', 'detail', '42']);
    await expect(createQueryClient().fetchQuery(options)).resolves.toEqual(
      productGroup
    );
    expect(fetchProductGroup).toHaveBeenCalledWith(42);
  });

  it('throws the normalized API error from the fetcher', async () => {
    const error = {
      status: 404,
      message: 'Product group not found.',
    };
    const options = productGroupQueryOptions('42', async () => ({
      ok: false as const,
      error,
    }));

    await expect(createQueryClient().fetchQuery(options)).rejects.toEqual(
      error
    );
  });
});

describe('productVariantsListQueryOptions', () => {
  it('uses a stable paginated key and unwraps fetched product variants', async () => {
    const input = { page: 1, size: 10, sort: ['name,asc'] };
    const filter = { search: 'tote' };
    const productVariants = {
      content: [],
      page: { size: 10, number: 1, totalElements: 0, totalPages: 0 },
    };
    const fetchProductVariants = vi.fn(async () => ({
      ok: true as const,
      data: productVariants,
    }));
    const options = productVariantsListQueryOptions(
      fetchProductVariants,
      input,
      filter
    );

    expect(
      productVariantsListQueryOptions(fetchProductVariants).queryKey
    ).toEqual(['product-variants', 'list', {}, {}]);
    expect(options.queryKey).toEqual([
      'product-variants',
      'list',
      input,
      filter,
    ]);
    await expect(createQueryClient().fetchQuery(options)).resolves.toEqual(
      productVariants
    );
    expect(fetchProductVariants).toHaveBeenCalledWith(input, filter);
  });
});
