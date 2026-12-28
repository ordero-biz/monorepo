import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useSupplyRowVirtualization } from './useSupplyRowVirtualization';

it('virtualizes only above 30 rows when adding and removing entries', ({
  onTestFinished,
}) => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  onTestFinished(() => scroll.mockRestore());
  const entries = Array.from({ length: 31 }, (_, index) => ({
    clientId: String(index),
    productVariant: null,
  }));
  const small = entries.slice(0, 30);
  const { result, rerender } = renderHook(useSupplyRowVirtualization, {
    initialProps: small,
  });
  expect(result.current.rowVirtualization).toBeUndefined();

  rerender(entries);
  expect(result.current.rowVirtualization).toBeDefined();

  rerender(small);
  expect(result.current.rowVirtualization).toBeUndefined();
});
