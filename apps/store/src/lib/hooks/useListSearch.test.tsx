import { act, renderHook } from '@testing-library/react';
import { useListSearch } from './useListSearch';

const navigationMocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  useSearchParams: () => navigationMocks.searchParams,
}));

describe('useListSearch', () => {
  const resetPaginationMock = vi.fn();
  const renderSearchHook = () =>
    renderHook(() => useListSearch({ resetPagination: resetPaginationMock }));
  const getUpdatedSearch = (search: string) => {
    const searchParams = new URLSearchParams(search);

    resetPaginationMock.mock.lastCall?.[0].updateSearchParams(searchParams);

    return searchParams.toString();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    resetPaginationMock.mockReset();
    navigationMocks.searchParams = new URLSearchParams();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('uses the search from the URL without navigating', () => {
    navigationMocks.searchParams = new URLSearchParams('search=rice');
    const { result } = renderSearchHook();

    act(() => vi.runAllTimers());

    expect(result.current.searchValue).toBe('rice');
    expect(result.current.submittedSearch).toBe('rice');
    expect(resetPaginationMock).not.toHaveBeenCalled();
  });

  it('submits the trimmed search once after typing stops', () => {
    const { result } = renderSearchHook();

    act(() => result.current.setSearchValue('ri'));
    act(() => vi.advanceTimersByTime(200));
    act(() => result.current.setSearchValue('rice '));
    act(() => vi.advanceTimersByTime(200));

    expect(result.current.submittedSearch).toBe('');

    act(() => vi.advanceTimersByTime(100));

    expect(result.current.submittedSearch).toBe('rice');
    expect(result.current.searchValue).toBe('rice ');
    expect(resetPaginationMock).toHaveBeenCalledExactlyOnceWith({
      replace: true,
      updateSearchParams: expect.any(Function),
    });
    expect(getUpdatedSearch('listMode=product-groups')).toBe(
      'listMode=product-groups&search=rice'
    );
  });

  it('submits immediately on request without repeating the search', () => {
    const { result } = renderSearchHook();

    act(() => result.current.setSearchValue('rice'));
    act(() => result.current.submitSearch());
    act(() => vi.runAllTimers());

    expect(resetPaginationMock).toHaveBeenCalledOnce();
  });

  it('clears the search at once', () => {
    navigationMocks.searchParams = new URLSearchParams('search=rice');
    const { result } = renderSearchHook();

    act(() => result.current.clearSearch());

    expect(result.current.searchValue).toBe('');
    expect(result.current.submittedSearch).toBe('');
    expect(resetPaginationMock).toHaveBeenCalledOnce();
  });

  it('removes a cleared search from the URL', () => {
    navigationMocks.searchParams = new URLSearchParams('search=rice');
    const { result } = renderSearchHook();

    act(() => result.current.setSearchValue(''));
    act(() => vi.runAllTimers());

    expect(result.current.submittedSearch).toBe('');
    expect(getUpdatedSearch('size=10&search=rice')).toBe('size=10');
  });

  it('keeps newer typing when the URL catches up with a submitted search', () => {
    const { rerender, result } = renderSearchHook();

    act(() => result.current.setSearchValue('ri'));
    act(() => result.current.submitSearch());
    act(() => result.current.setSearchValue('rice'));
    navigationMocks.searchParams = new URLSearchParams('search=ri');
    rerender();

    expect(result.current.searchValue).toBe('rice');
  });

  it('follows browser history changes', () => {
    navigationMocks.searchParams = new URLSearchParams('search=rice');
    const { rerender, result } = renderSearchHook();

    navigationMocks.searchParams = new URLSearchParams();
    rerender();

    expect(result.current.searchValue).toBe('');
    expect(result.current.submittedSearch).toBe('');
  });
});
