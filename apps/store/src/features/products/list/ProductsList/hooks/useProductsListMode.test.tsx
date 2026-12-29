import { act, renderHook } from '@testing-library/react';
import { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import { useProductsListMode } from './useProductsListMode';

describe('useProductsListMode', () => {
  const resetPaginationMock = vi.fn();

  beforeEach(() => {
    resetPaginationMock.mockReset();
  });

  it('defaults to variants', () => {
    const { result } = renderHook(() =>
      useProductsListMode({
        resetPagination: resetPaginationMock,
        searchParams: new URLSearchParams(),
      })
    );

    expect(result.current.listMode).toBe(PRODUCTS_LIST_MODE.variants);
  });

  it('uses the list mode from the URL', () => {
    const { result } = renderHook(() =>
      useProductsListMode({
        resetPagination: resetPaginationMock,
        searchParams: new URLSearchParams('listMode=products'),
      })
    );

    expect(result.current.listMode).toBe(PRODUCTS_LIST_MODE.products);
  });

  it('updates the list mode while resetting pagination', () => {
    const { result } = renderHook(() =>
      useProductsListMode({
        resetPagination: resetPaginationMock,
        searchParams: new URLSearchParams(),
      })
    );

    act(() => result.current.setListMode(PRODUCTS_LIST_MODE.products));

    expect(resetPaginationMock).toHaveBeenCalledExactlyOnceWith({
      updateSearchParams: expect.any(Function),
    });

    const nextSearchParams = new URLSearchParams();
    resetPaginationMock.mock.calls[0][0].updateSearchParams(nextSearchParams);
    expect(nextSearchParams.get('listMode')).toBe(PRODUCTS_LIST_MODE.products);
  });

  it('does not navigate when selecting the active list mode', () => {
    const { result } = renderHook(() =>
      useProductsListMode({
        resetPagination: resetPaginationMock,
        searchParams: new URLSearchParams('listMode=products'),
      })
    );

    act(() => result.current.setListMode(PRODUCTS_LIST_MODE.products));

    expect(resetPaginationMock).not.toHaveBeenCalled();
  });
});
