import { act, renderHook } from '@testing-library/react';
import { type ListSearchMode, useListSearch } from './useListSearch';

describe('useListSearch', () => {
  let currentSearchParams: URLSearchParams;
  const resetPaginationMock = vi.fn();

  const renderSearchHook = ({
    debounceMs,
    mode,
  }: {
    debounceMs?: number;
    mode?: ListSearchMode;
  } = {}) =>
    renderHook(
      ({
        resetPagination,
        searchParams,
      }: {
        resetPagination: typeof resetPaginationMock;
        searchParams: URLSearchParams;
      }) => useListSearch({ debounceMs, mode, resetPagination, searchParams }),
      {
        initialProps: {
          resetPagination: resetPaginationMock,
          searchParams: currentSearchParams,
        },
      }
    );

  const getUpdatedSearch = (search: string) => {
    const searchParams = new URLSearchParams(search);

    resetPaginationMock.mock.lastCall?.[0].updateSearchParams(searchParams);

    return searchParams.toString();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    currentSearchParams = new URLSearchParams();
    resetPaginationMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('uses the search from the URL without navigating', () => {
    currentSearchParams = new URLSearchParams('search=rice');
    const { result } = renderSearchHook();

    act(() => vi.runAllTimers());

    expect(result.current.searchValue).toBe('rice');
    expect(result.current.submittedSearch).toBe('rice');
    expect(resetPaginationMock).not.toHaveBeenCalled();
  });

  it('submits the trimmed search once after typing stops', () => {
    const { rerender, result } = renderSearchHook();

    act(() => result.current.setSearchValue('ri'));
    act(() => vi.advanceTimersByTime(200));
    act(() => result.current.setSearchValue('rice '));
    act(() => vi.advanceTimersByTime(200));

    expect(result.current.submittedSearch).toBe('');

    act(() => vi.advanceTimersByTime(100));

    expect(resetPaginationMock).toHaveBeenCalledExactlyOnceWith({
      replace: true,
      updateSearchParams: expect.any(Function),
    });
    expect(getUpdatedSearch('listMode=products')).toBe(
      'listMode=products&search=rice'
    );

    rerender({
      resetPagination: resetPaginationMock,
      searchParams: new URLSearchParams('search=rice'),
    });

    expect(result.current.submittedSearch).toBe('rice');
    expect(result.current.searchValue).toBe('rice ');
  });

  it('submits immediately on request without repeating the search', () => {
    const { rerender, result } = renderSearchHook();

    act(() => result.current.setSearchValue('rice'));
    act(() => result.current.submitSearch());
    rerender({
      resetPagination: resetPaginationMock,
      searchParams: new URLSearchParams('search=rice'),
    });
    act(() => vi.runAllTimers());

    expect(resetPaginationMock).toHaveBeenCalledOnce();
  });

  it('clears the search at once', () => {
    currentSearchParams = new URLSearchParams('search=rice');
    const { rerender, result } = renderSearchHook();

    act(() => result.current.clearSearch());
    expect(result.current.searchValue).toBe('');
    expect(resetPaginationMock).toHaveBeenCalledOnce();

    rerender({
      resetPagination: resetPaginationMock,
      searchParams: new URLSearchParams(),
    });
    expect(result.current.submittedSearch).toBe('');
  });

  it('removes a cleared search from the URL', () => {
    currentSearchParams = new URLSearchParams('search=rice');
    const { result } = renderSearchHook();

    act(() => result.current.setSearchValue(''));
    act(() => vi.runAllTimers());

    expect(getUpdatedSearch('size=10&search=rice')).toBe('size=10');
  });

  it('keeps newer typing when the URL catches up with a submitted search', () => {
    const { rerender, result } = renderSearchHook();

    act(() => result.current.setSearchValue('ri'));
    act(() => result.current.submitSearch());
    act(() => result.current.setSearchValue('rice'));
    rerender({
      resetPagination: resetPaginationMock,
      searchParams: new URLSearchParams('search=ri'),
    });

    expect(result.current.searchValue).toBe('rice');
    expect(result.current.submittedSearch).toBe('ri');
  });

  it('does not reset the debounce timer when resetPagination changes identity', () => {
    const initialResetPagination = vi.fn();
    const nextResetPagination = vi.fn();
    const { rerender, result } = renderHook(
      ({ resetPagination, searchParams }) =>
        useListSearch({ resetPagination, searchParams }),
      {
        initialProps: {
          resetPagination: initialResetPagination,
          searchParams: currentSearchParams,
        },
      }
    );

    act(() => result.current.setSearchValue('rice'));
    act(() => vi.advanceTimersByTime(200));

    rerender({
      resetPagination: nextResetPagination,
      searchParams: currentSearchParams,
    });
    act(() => vi.advanceTimersByTime(100));

    expect(initialResetPagination).not.toHaveBeenCalled();
    expect(nextResetPagination).toHaveBeenCalledOnce();
  });

  it('follows browser history changes', () => {
    currentSearchParams = new URLSearchParams('search=rice');
    const { rerender, result } = renderSearchHook();

    rerender({
      resetPagination: resetPaginationMock,
      searchParams: new URLSearchParams(),
    });

    expect(result.current.searchValue).toBe('');
    expect(result.current.submittedSearch).toBe('');
  });

  it('waits for submitSearch when mode is manual', () => {
    const { rerender, result } = renderSearchHook({ mode: 'manual' });

    act(() => result.current.setSearchValue('rice'));
    act(() => vi.runAllTimers());

    expect(result.current.searchValue).toBe('rice');
    expect(result.current.submittedSearch).toBe('');
    expect(result.current.hasPendingSearch).toBe(true);
    expect(resetPaginationMock).not.toHaveBeenCalled();

    act(() => result.current.submitSearch());
    expect(resetPaginationMock).toHaveBeenCalledOnce();

    rerender({
      resetPagination: resetPaginationMock,
      searchParams: new URLSearchParams('search=rice'),
    });

    expect(result.current.submittedSearch).toBe('rice');
    expect(result.current.hasPendingSearch).toBe(false);
  });

  it('clears immediately when mode is manual', () => {
    currentSearchParams = new URLSearchParams('search=rice');
    const { rerender, result } = renderSearchHook({ mode: 'manual' });

    act(() => result.current.clearSearch());
    expect(result.current.searchValue).toBe('');
    expect(resetPaginationMock).toHaveBeenCalledOnce();

    rerender({
      resetPagination: resetPaginationMock,
      searchParams: new URLSearchParams(),
    });
    expect(result.current.submittedSearch).toBe('');
  });

  it('respects a custom debounceMs in auto mode', () => {
    const { result } = renderSearchHook({ debounceMs: 500, mode: 'auto' });

    act(() => result.current.setSearchValue('rice'));
    act(() => vi.advanceTimersByTime(300));

    expect(resetPaginationMock).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(200));

    expect(resetPaginationMock).toHaveBeenCalledOnce();
  });
});
