import { act, renderHook } from '@testing-library/react';
import { useScrollAfterAppend } from './useScrollAfterAppend';

describe('useScrollAfterAppend', () => {
  it('scrolls the target element into view once the count reaches the scheduled count', () => {
    const scrollIntoView = vi.fn();
    const element = document.createElement('button');
    element.scrollIntoView = scrollIntoView;

    const { result, rerender } = renderHook(
      ({ count }) => useScrollAfterAppend<HTMLButtonElement>(count),
      { initialProps: { count: 1 } }
    );

    result.current.targetRef.current = element;

    act(() => {
      result.current.scheduleScroll();
    });

    expect(scrollIntoView).not.toHaveBeenCalled();

    rerender({ count: 2 });

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'center',
      inline: 'nearest',
    });

    // Does not scroll again on subsequent count changes without scheduling.
    rerender({ count: 3 });
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('supports scheduling a specific target count', () => {
    const scrollIntoView = vi.fn();
    const element = document.createElement('button');
    element.scrollIntoView = scrollIntoView;

    const { result, rerender } = renderHook(
      ({ count }) => useScrollAfterAppend<HTMLButtonElement>(count),
      { initialProps: { count: 2 } }
    );

    result.current.targetRef.current = element;

    act(() => {
      result.current.scheduleScroll(4);
    });

    rerender({ count: 3 });
    expect(scrollIntoView).not.toHaveBeenCalled();

    rerender({ count: 4 });
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('keeps scheduleScroll referentially stable and uses the latest count', () => {
    const scrollIntoView = vi.fn();
    const element = document.createElement('button');
    element.scrollIntoView = scrollIntoView;

    const { result, rerender } = renderHook(
      ({ count }) => useScrollAfterAppend<HTMLButtonElement>(count),
      { initialProps: { count: 1 } }
    );

    result.current.targetRef.current = element;
    const initialScheduleScroll = result.current.scheduleScroll;
    rerender({ count: 2 });

    expect(result.current.scheduleScroll).toBe(initialScheduleScroll);

    act(() => {
      initialScheduleScroll();
    });

    expect(scrollIntoView).not.toHaveBeenCalled();

    rerender({ count: 3 });

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });
});
