import { act, renderHook } from '@testing-library/react';
import { useListSearchParams } from './useListSearchParams';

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

describe('useListSearchParams', () => {
  beforeEach(() => {
    navigationMocks.push.mockReset();
    navigationMocks.replace.mockReset();
    navigationMocks.searchParams = new URLSearchParams();
  });

  it('resets pagination while preserving active filters', () => {
    navigationMocks.searchParams = new URLSearchParams(
      'page=2&size=25&sort=name%2Casc&filter=active'
    );
    const { result } = renderHook(() => useListSearchParams({}));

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
    const { result } = renderHook(() => useListSearchParams({}));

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
    const { result } = renderHook(() => useListSearchParams({}));

    act(() => result.current.resetPagination());

    expect(navigationMocks.push).not.toHaveBeenCalled();
  });

  it('replaces the URL when correcting pagination', () => {
    navigationMocks.searchParams = new URLSearchParams(
      'page=2&size=10&sort=name%2Casc&filter=active'
    );
    const { result } = renderHook(() => useListSearchParams({}));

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

    renderHook(() => useListSearchParams({}));

    expect(navigationMocks.replace).toHaveBeenCalledWith(
      '/products?page=1&size=25&sort=name%2Casc&filter=active',
      { scroll: false }
    );
  });

  it('replaces disallowed size values with the default page size', () => {
    navigationMocks.searchParams = new URLSearchParams(
      'page=2&size=1000&sort=name%2Casc'
    );

    const { result } = renderHook(() => useListSearchParams({}));

    expect(result.current.size).toBe(10);
    expect(navigationMocks.replace).toHaveBeenCalledExactlyOnceWith(
      '/products?page=2&size=10&sort=name%2Casc',
      { scroll: false }
    );
  });

  it('replaces invalid page and disallowed size in one navigation', () => {
    navigationMocks.searchParams = new URLSearchParams('page=0&size=1000');

    const { result } = renderHook(() => useListSearchParams({}));

    expect(result.current.paginationInput).toEqual({ page: 1, size: 10 });
    expect(navigationMocks.replace).toHaveBeenCalledExactlyOnceWith(
      '/products?page=1&size=10',
      { scroll: false }
    );
  });

  it('updates search params when resetting the first page', () => {
    const { result } = renderHook(() => useListSearchParams({}));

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
    const { rerender, result } = renderHook(() => useListSearchParams({}));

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
    const { rerender, result } = renderHook(() => useListSearchParams({}));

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

  it('uses the latest pending page and size when resetPagination runs synchronously after setPagination', () => {
    navigationMocks.searchParams = new URLSearchParams('page=1&size=10');
    const { result } = renderHook(() => useListSearchParams({}));

    act(() => {
      result.current.setPagination({ page: 2, size: 25 });
      result.current.resetPagination();
    });

    expect(navigationMocks.push).toHaveBeenLastCalledWith(
      '/products?page=1&size=25',
      { scroll: false }
    );
    expect(result.current.page).toBe(1);
    expect(result.current.size).toBe(25);
  });

  it('does not navigate when the updated search params match the settled URL', () => {
    navigationMocks.searchParams = new URLSearchParams('page=1&size=10');
    const { result } = renderHook(() => useListSearchParams({}));

    act(() => {
      result.current.resetPagination({
        updateSearchParams: (searchParams) => {
          searchParams.delete('categoryId');
        },
      });
    });

    expect(navigationMocks.push).not.toHaveBeenCalled();
    expect(navigationMocks.replace).not.toHaveBeenCalled();
  });

  it('clears stale queued entries on popstate so Back/Forward is not swallowed', () => {
    navigationMocks.searchParams = new URLSearchParams('page=1&size=10');
    const { rerender, result } = renderHook(() => useListSearchParams({}));

    // Initiate page=2, then revert to the already-settled page=1 before page=2 emits.
    act(() => {
      result.current.setPagination({ page: 2, size: 10 });
      result.current.setPagination({ page: 1, size: 10 });
    });

    expect(result.current.page).toBe(1);

    // Later Back/Forward navigates to page=2 without page=2 having emitted earlier.
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    navigationMocks.searchParams = new URLSearchParams('page=2&size=10');
    rerender();

    expect(result.current.page).toBe(2);
    expect(result.current.searchParams.get('page')).toBe('2');
  });

  it('clears pending state on popstate even when searchParams does not change', () => {
    navigationMocks.searchParams = new URLSearchParams('page=1&size=10');
    const { result } = renderHook(() => useListSearchParams({}));

    act(() => {
      result.current.setPagination({
        page: 1,
        size: 10,
        updateSearchParams: (searchParams) => {
          searchParams.set('categoryId', '5');
        },
      });
    });

    expect(result.current.searchParams.get('categoryId')).toBe('5');

    // Back returns to the already-settled URL before the push updates useSearchParams().
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(result.current.searchParams.get('categoryId')).toBeNull();

    act(() => {
      result.current.setPagination({ page: 2, size: 10 });
    });

    expect(navigationMocks.push).toHaveBeenLastCalledWith(
      '/products?page=2&size=10',
      { scroll: false }
    );
  });
});
