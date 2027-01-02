import { renderHook } from '@testing-library/react';
import { useVirtualizedRowDetails } from './useVirtualizedRowDetails';

describe('useVirtualizedRowDetails', () => {
  it('stops checking expansion flags after the first open row', () => {
    const readLaterFlag = vi.fn(() => false);
    const expanded = {
      a: true,
      get offscreen() {
        return readLaterFlag();
      },
    };
    const { result } = renderHook(() =>
      useVirtualizedRowDetails([{ id: 'a' }], expanded, vi.fn())
    );
    expect(result.current?.bodyRowCount).toBe(2);
    expect(readLaterFlag).not.toHaveBeenCalled();
  });

  it('skips the row scan when disabled or when every detail is collapsed', () => {
    const readId = vi.fn(() => 'a');
    const rows = [
      {
        get id() {
          return readId();
        },
      },
    ];
    const resizeRow = vi.fn();
    const { result, rerender } = renderHook(
      ({ enabled, expanded }) =>
        useVirtualizedRowDetails(
          rows,
          { a: expanded },
          enabled ? resizeRow : undefined
        ),
      { initialProps: { enabled: false, expanded: true } }
    );
    expect(result.current).toBeUndefined();
    rerender({ enabled: true, expanded: false });
    expect(result.current?.bodyRowCount).toBe(1);
    expect(result.current?.detailsBefore).toBeUndefined();
    expect(readId).not.toHaveBeenCalled();

    rerender({ enabled: true, expanded: true });
    expect(result.current?.bodyRowCount).toBe(2);
    expect(result.current?.detailsBefore).toEqual([0, 1]);
    readId.mockClear();
    rerender({ enabled: true, expanded: false });
    expect(readId).not.toHaveBeenCalled();
    expect(result.current?.bodyRowCount).toBe(1);
  });
});
