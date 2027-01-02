import { act, renderHook } from '@testing-library/react';
import { useProductsListCategories } from './useProductsListCategories';

const categoryQueryMocks = vi.hoisted(() => ({
  data: undefined as
    | { id: number; name: string; status: 'ACTIVE' | 'DRAFT' }
    | undefined,
  isError: false,
}));

vi.mock('@/lib/hooks/categories/useCategoryQueries', () => ({
  useCategoryQueries: (categoryIds: readonly number[]) =>
    categoryIds.map((id) => ({
      data:
        categoryQueryMocks.data?.id === id
          ? categoryQueryMocks.data
          : undefined,
      isError: categoryQueryMocks.isError,
    })),
}));

describe('useProductsListCategories', () => {
  const resetPaginationMock = vi.fn();

  beforeEach(() => {
    resetPaginationMock.mockReset();
    categoryQueryMocks.data = undefined;
    categoryQueryMocks.isError = false;
  });

  it('keeps the selected category name visible while its query loads', () => {
    const { rerender, result } = renderHook(
      ({ searchParams }) =>
        useProductsListCategories({
          resetPagination: resetPaginationMock,
          searchParams,
        }),
      { initialProps: { searchParams: new URLSearchParams() } }
    );

    act(() => {
      result.current.setCategories([
        { id: 5, name: 'Coffee', status: 'ACTIVE' },
      ]);
    });

    const nextSearchParams = new URLSearchParams();
    resetPaginationMock.mock.calls[0][0].updateSearchParams(nextSearchParams);
    expect(nextSearchParams.get('categoryIds')).toBe('5');

    rerender({ searchParams: nextSearchParams });
    expect(result.current.categories).toEqual([
      {
        id: 5,
        name: 'Coffee',
        status: 'ACTIVE',
      },
    ]);

    act(() => {
      result.current.setCategories([]);
    });

    const clearedSearchParams = new URLSearchParams(nextSearchParams);
    resetPaginationMock.mock.calls[1][0].updateSearchParams(
      clearedSearchParams
    );
    expect(clearedSearchParams.get('categoryIds')).toBeNull();
  });

  it('skips updating when selecting the active category', () => {
    const { result } = renderHook(() =>
      useProductsListCategories({
        resetPagination: resetPaginationMock,
        searchParams: new URLSearchParams('categoryIds=5'),
      })
    );

    act(() => {
      result.current.setCategories([
        { id: 5, name: 'Coffee', status: 'ACTIVE' },
      ]);
    });

    expect(resetPaginationMock).not.toHaveBeenCalled();
  });

  it('adds a category to the selected ones and keeps each name', () => {
    categoryQueryMocks.data = { id: 9, name: 'Tea', status: 'ACTIVE' };
    const { rerender, result } = renderHook(
      ({ searchParams }) =>
        useProductsListCategories({
          resetPagination: resetPaginationMock,
          searchParams,
        }),
      { initialProps: { searchParams: new URLSearchParams('categoryIds=9') } }
    );

    act(() => {
      result.current.setCategories([
        ...result.current.categories,
        { id: 5, name: 'Coffee', status: 'DRAFT' },
      ]);
    });

    const nextSearchParams = new URLSearchParams('categoryIds=9');
    resetPaginationMock.mock.calls[0][0].updateSearchParams(nextSearchParams);
    expect(nextSearchParams.getAll('categoryIds')).toEqual(['9', '5']);

    rerender({ searchParams: nextSearchParams });
    expect(result.current.categories).toEqual([
      { id: 9, name: 'Tea', status: 'ACTIVE' },
      { id: 5, name: 'Coffee', status: 'DRAFT' },
    ]);
  });

  it('returns a loading label until the category name resolves', () => {
    const { rerender, result } = renderHook(() =>
      useProductsListCategories({
        resetPagination: resetPaginationMock,
        searchParams: new URLSearchParams('categoryIds=9'),
      })
    );

    expect(result.current.categories).toEqual([{ id: 9, name: 'Loading...' }]);

    categoryQueryMocks.data = { id: 9, name: 'Tea', status: 'ACTIVE' };
    rerender();
    expect(result.current.categories).toEqual([
      {
        id: 9,
        name: 'Tea',
        status: 'ACTIVE',
      },
    ]);

    categoryQueryMocks.data = undefined;
    categoryQueryMocks.isError = true;
    rerender();
    expect(result.current.categories).toEqual([
      {
        id: 9,
        name: 'Unknown category',
      },
    ]);
  });

  it('shows Unknown category when a locally selected category fails to load', () => {
    const { rerender, result } = renderHook(
      ({ searchParams }) =>
        useProductsListCategories({
          resetPagination: resetPaginationMock,
          searchParams,
        }),
      { initialProps: { searchParams: new URLSearchParams() } }
    );

    act(() => {
      result.current.setCategories([
        { id: 5, name: 'Coffee', status: 'ACTIVE' },
      ]);
    });

    rerender({ searchParams: new URLSearchParams('categoryIds=5') });
    expect(result.current.categories).toEqual([
      {
        id: 5,
        name: 'Coffee',
        status: 'ACTIVE',
      },
    ]);

    categoryQueryMocks.isError = true;
    rerender({ searchParams: new URLSearchParams('categoryIds=5') });
    expect(result.current.categories).toEqual([
      {
        id: 5,
        name: 'Unknown category',
      },
    ]);
  });

  it('keeps cached name and status when a background refetch fails', () => {
    categoryQueryMocks.data = { id: 9, name: 'Tea', status: 'DRAFT' };

    const { rerender, result } = renderHook(() =>
      useProductsListCategories({
        resetPagination: resetPaginationMock,
        searchParams: new URLSearchParams('categoryIds=9'),
      })
    );

    expect(result.current.categories).toEqual([
      {
        id: 9,
        name: 'Tea',
        status: 'DRAFT',
      },
    ]);

    categoryQueryMocks.isError = true;
    rerender();
    expect(result.current.categories).toEqual([
      {
        id: 9,
        name: 'Tea',
        status: 'DRAFT',
      },
    ]);
  });
});
