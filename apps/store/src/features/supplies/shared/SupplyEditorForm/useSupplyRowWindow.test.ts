import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useSupplyRowWindow } from './useSupplyRowWindow';

it('windows above 30 rows and remembers the full-table preference across the threshold', ({
  onTestFinished,
}) => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  onTestFinished(() => scroll.mockRestore());
  const entries = Array.from({ length: 31 }, (_, index) => ({
    clientId: String(index),
    productVariant: null,
  }));
  const small = entries.slice(0, 30);
  const { result, rerender } = renderHook(useSupplyRowWindow, {
    initialProps: small,
  });
  expect(result.current.canToggle).toBe(false);
  expect(result.current.rowWindow).toBeUndefined();

  rerender(entries);
  expect(result.current.canToggle).toBe(true);
  expect(result.current.rowWindow).toBeDefined();
  act(() => result.current.toggleShowAll());
  expect(result.current.showAll).toBe(true);
  expect(result.current.rowWindow).toBeUndefined();

  rerender(small);
  expect(result.current.canToggle).toBe(false);
  rerender(entries);
  expect(result.current.rowWindow).toBeUndefined();
  act(() => result.current.toggleShowAll());
  expect(result.current.showAll).toBe(false);
  expect(result.current.rowWindow).toBeDefined();
});
