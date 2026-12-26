import { act, renderHook } from '@testing-library/react';
import { useProductsListCategory } from './useProductsListCategory';

const navigationMocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
}));

const categoryQueryMocks = vi.hoisted(() => ({
  data: undefined as { id: number; name: string } | undefined,
  isError: false,
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  useSearchParams: () => navigationMocks.searchParams,
}));

vi.mock('@/lib/hooks/categories/useCategoryQuery', () => ({
  useCategoryQuery: () => categoryQueryMocks,
}));

describe('useProductsListCategory', () => {
  const resetPaginationMock = vi.fn();

  beforeEach(() => {
    resetPaginationMock.mockReset();
    navigationMocks.searchParams = new URLSearchParams();
    categoryQueryMocks.data = undefined;
    categoryQueryMocks.isError = false;
  });

  it('ignores stale URL updates while a newer category change is pending', () => {
    const { rerender, result } = renderHook(() =>
      useProductsListCategory({ resetPagination: resetPaginationMock })
    );

    act(() => {
      result.current.setCategory({ id: 5, name: 'Coffee' });
      result.current.setCategory(null);
    });
    expect(result.current.category).toBeNull();

    // First navigation catches up with categoryId=5 while the clear is still pending.
    navigationMocks.searchParams = new URLSearchParams('categoryId=5');
    rerender();
    expect(result.current.category).toBeNull();

    // Clear navigation settles, so later Back/Forward updates apply normally.
    navigationMocks.searchParams = new URLSearchParams();
    rerender();
    expect(result.current.category).toBeNull();

    navigationMocks.searchParams = new URLSearchParams('categoryId=5');
    rerender();
    expect(result.current.category).toEqual({
      id: 5,
      name: 'Loading...',
    });
  });

  it('returns a loading label until the category name resolves', () => {
    navigationMocks.searchParams = new URLSearchParams('categoryId=9');

    const { rerender, result } = renderHook(() =>
      useProductsListCategory({ resetPagination: resetPaginationMock })
    );

    expect(result.current.category).toEqual({ id: 9, name: 'Loading...' });

    categoryQueryMocks.data = { id: 9, name: 'Tea' };
    rerender();
    expect(result.current.category).toEqual({ id: 9, name: 'Tea' });

    categoryQueryMocks.data = undefined;
    categoryQueryMocks.isError = true;
    rerender();
    expect(result.current.category).toEqual({
      id: 9,
      name: 'Unknown category',
    });
  });
});
