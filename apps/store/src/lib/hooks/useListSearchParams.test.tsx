import { act, renderHook } from '@testing-library/react';
import { usePaginationSearchParams } from './usePaginationSearchParams';

const navigationMocks = vi.hoisted(() => ({
  pathname: '/products',
  push: vi.fn(),
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  usePathname: () => navigationMocks.pathname,
  useRouter: () => ({
    push: navigationMocks.push,
    replace: navigationMocks.replace,
  }),
  useSearchParams: () => navigationMocks.searchParams,
}));

describe('usePaginationSearchParams', () => {
  beforeEach(() => {
    navigationMocks.push.mockReset();
    navigationMocks.replace.mockReset();
    navigationMocks.searchParams = new URLSearchParams();
  });

  it('resets pagination while preserving active filters', () => {
    navigationMocks.searchParams = new URLSearchParams(
      'page=2&size=25&sort=name%2Casc&filter=active'
    );
    const { result } = renderHook(() => usePaginationSearchParams({}));

    act(() => result.current.resetPagination());

    expect(result.current.paginationInput).toEqual({
      page: 1,
      size: 25,
      sort: ['name,asc'],
    });
    expect(navigationMocks.push).toHaveBeenCalledWith(
      '/products?page=1&size=25&sort=name%2Casc&filter=active',
      { scroll: false }
    );
  });

  it('keeps an update whose navigation has not settled', () => {
    navigationMocks.searchParams = new URLSearchParams('page=1&size=10');
    const { result } = renderHook(() => usePaginationSearchParams({}));

    act(() =>
      result.current.resetPagination({
        replace: true,
        updateSearchParams: (searchParams) => {
          searchParams.set('search', 'rice');
        },
      })
    );
    act(() => result.current.setPagination({ page: 2, size: 10 }));

    expect(navigationMocks.replace).toHaveBeenCalledExactlyOnceWith(
      '/products?page=1&size=10&search=rice',
      { scroll: false }
    );
    expect(navigationMocks.push).toHaveBeenCalledExactlyOnceWith(
      '/products?page=2&size=10&search=rice',
      { scroll: false }
    );
  });

  it('does not navigate when pagination is already reset', () => {
    const { result } = renderHook(() => usePaginationSearchParams({}));

    act(() => result.current.resetPagination());

    expect(navigationMocks.push).not.toHaveBeenCalled();
  });

  it('replaces the URL when correcting pagination', () => {
    navigationMocks.searchParams = new URLSearchParams(
      'page=2&size=10&sort=name%2Casc&filter=active'
    );
    const { result } = renderHook(() => usePaginationSearchParams({}));

    act(() =>
      result.current.setPagination({ page: 1, size: 10, replace: true })
    );

    expect(result.current.paginationInput).toEqual({
      page: 1,
      size: 10,
      sort: ['name,asc'],
    });
    expect(navigationMocks.replace).toHaveBeenCalledExactlyOnceWith(
      '/products?page=1&size=10&sort=name%2Casc&filter=active',
      { scroll: false }
    );
    expect(navigationMocks.push).not.toHaveBeenCalled();
  });

  it('replaces legacy zero-based page URLs with the first page', () => {
    navigationMocks.searchParams = new URLSearchParams(
      'page=0&size=25&sort=name%2Casc&filter=active'
    );

    renderHook(() => usePaginationSearchParams({}));

    expect(navigationMocks.replace).toHaveBeenCalledWith(
      '/products?page=1&size=25&sort=name%2Casc&filter=active',
      { scroll: false }
    );
  });

  it('updates search params when resetting the first page', () => {
    const { result } = renderHook(() => usePaginationSearchParams({}));

    act(() =>
      result.current.resetPagination({
        updateSearchParams: (searchParams) => {
          searchParams.set('listMode', 'products');
        },
      })
    );

    const [url, options] = navigationMocks.push.mock.calls[0];

    expect(
      Object.fromEntries(new URL(url, 'http://localhost').searchParams)
    ).toEqual({
      page: '1',
      size: '10',
      listMode: 'products',
    });
    expect(options).toEqual({ scroll: false });
  });

  it('keeps the latest pending URL update when an earlier navigation settles', () => {
    navigationMocks.searchParams = new URLSearchParams('page=2&size=25');
    const { rerender, result } = renderHook(() =>
      usePaginationSearchParams({})
    );

    act(() => {
      result.current.resetPagination({
        updateSearchParams: (searchParams) => {
          searchParams.set('listMode', 'products');
        },
      });
      result.current.resetPagination({
        updateSearchParams: (searchParams) => {
          searchParams.set('listMode', 'variants');
        },
      });
    });

    expect(result.current.searchParams.get('listMode')).toBe('variants');

    // First push settles while the second push is still in flight.
    navigationMocks.searchParams = new URLSearchParams(
      'page=1&size=25&listMode=products'
    );
    rerender();
    expect(result.current.searchParams.get('listMode')).toBe('variants');

    // Second push settles; later external updates apply normally.
    navigationMocks.searchParams = new URLSearchParams(
      'page=1&size=25&listMode=variants'
    );
    rerender();
    expect(result.current.searchParams.get('listMode')).toBe('variants');

    navigationMocks.searchParams = new URLSearchParams(
      'page=1&size=25&listMode=products'
    );
    rerender();
    expect(result.current.searchParams.get('listMode')).toBe('products');
  });

  it('clears pending state when an external navigation occurs mid-flight', () => {
    navigationMocks.searchParams = new URLSearchParams('page=1&size=10');
    const { rerender, result } = renderHook(() =>
      usePaginationSearchParams({})
    );

    act(() => {
      result.current.setPagination({
        page: 2,
        size: 10,
        updateSearchParams: (searchParams) => {
          searchParams.set('categoryId', '5');
        },
      });
    });

    expect(result.current.page).toBe(2);
    expect(result.current.searchParams.get('categoryId')).toBe('5');

    // Back/Forward navigates to a URL outside the pending queue.
    navigationMocks.searchParams = new URLSearchParams(
      'page=3&size=25&search=tea'
    );
    rerender();

    expect(result.current.page).toBe(3);
    expect(result.current.size).toBe(25);
    expect(result.current.searchParams.get('categoryId')).toBeNull();
    expect(result.current.searchParams.get('search')).toBe('tea');
  });
});
